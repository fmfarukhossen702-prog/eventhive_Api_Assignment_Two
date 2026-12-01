import { pool } from "../../config/db";
import type { CreateBookingRecord } from "./booking.interface";

type BookingResult =
  | { status: "not_found" }
  | { status: "own_event" }
  | { status: "event_passed" }
  | { status: "insufficient_seats" }
  | { status: "booked"; booking: Record<string, unknown> };

const createBookingRepository = async (
  payload: CreateBookingRecord
): Promise<BookingResult> => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const eventResult = await client.query(
      `SELECT id, organizer_id, date, available_seats, price
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [payload.event_id]
    );
    const event = eventResult.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "not_found" };
    }

    if (Number(event.organizer_id) === payload.attendee_id) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "own_event" };
    }

    if (new Date(event.date).getTime() < Date.now()) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "event_passed" };
    }

    if (Number(event.available_seats) < payload.tickets_booked) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "insufficient_seats" };
    }

    const totalPrice = (
      Number(event.price) * payload.tickets_booked
    ).toFixed(2);

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [payload.tickets_booked, payload.event_id]
    );

    const bookingResult = await client.query(
      `INSERT INTO bookings
         (event_id, attendee_id, tickets_booked, total_price, status)
       VALUES ($1, $2, $3, $4, 'confirmed')
       RETURNING id, event_id, attendee_id, tickets_booked, total_price,
                 status, created_at, updated_at`,
      [
        payload.event_id,
        payload.attendee_id,
        payload.tickets_booked,
        totalPrice,
      ]
    );

    const booking = bookingResult.rows[0];
    if (!booking) {
      throw new Error("Booking insert did not return a booking");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return { status: "booked", booking };
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }
    throw error;
  } finally {
    client.release();
  }
};

const getUserBookingsRepository = async (attendeeId : number)=>{

    const result = await pool.query(`
        SELECT
        b.id, 
        e.id AS event_id,
        e.title AS event_title,
        e.date AS event_date,
        e.location AS event_location,
        b.tickets_booked,
        b. total_price,
        b.status, 
        b.created_at
        FROM bookings b
        JOIN events e ON e.id= b.event_id WHERE b. attendee_id = $1 ORDER BY b.created_at DESC

        `,[attendeeId])

        return result
}


const cancelBookingRepository = async (
  bookingId: number,
  attendeeId: number,
) => {
  const client = await pool.connect();
  let transactionStarted = false;

  const rollbackSafely = async () => {
    if (!transactionStarted) return;
    try {
      await client.query("ROLLBACK");
    } finally {
      transactionStarted = false;
    }
  };

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const result = await client.query(
      `SELECT
         b.id,
         b.event_id,
         b.attendee_id,
         b.tickets_booked,
         b.total_price,
         b.status,
         b.created_at,
         b.updated_at,
         e.date AS event_date,
         e.total_seats AS event_total_seats
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE OF b, e`,
      [bookingId],
    );

    const booking = result.rows[0];

    if (!booking) {
      await rollbackSafely();
      return { status: "not_found" as const };
    }

    if (Number(booking.attendee_id) !== attendeeId) {
      await rollbackSafely();
      return { status: "forbidden" as const };
    }

    if (booking.status === "cancelled") {
      await rollbackSafely();
      return { status: "already_cancelled" as const };
    }

    if (new Date(booking.event_date).getTime() <= Date.now()) {
      await rollbackSafely();
      return { status: "event_passed" as const };
    }

    await client.query(
      `UPDATE events
       SET available_seats = LEAST(total_seats, available_seats + $1),
           updated_at = NOW()
       WHERE id = $2`,
      [Number(booking.tickets_booked), Number(booking.event_id)],
    );

    const updatedResult = await client.query(
      `UPDATE bookings
       SET status = 'cancelled',
           updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked,
                 total_price, status, created_at, updated_at`,
      [bookingId],
    );

    const cancelledBooking = updatedResult.rows[0];
    if (!cancelledBooking) {
      throw new Error("Cancelled booking was not returned");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return { status: "cancelled" as const, booking: cancelledBooking };
  } catch (error) {
    try {
      await rollbackSafely();
    } catch {

    }
    throw error;
  } finally {
    client.release();
  }
};



export const bookingRepository = {
  createBookingRepository,
  getUserBookingsRepository,
  cancelBookingRepository,
};