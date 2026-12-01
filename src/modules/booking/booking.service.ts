
import { AppError } from "../../utils/AppError";
import type { BookEventTicketsInput } from "./booking.interface";
import { bookingRepository } from "./booking.repository";

const bookEventTicketsService = async( payload: unknown, attendeeId: number ) => {
  if ( typeof payload !== "object" || payload === null || Array.isArray(payload)) {
    throw new AppError(400, "Validation failure");
  }

  const body = payload as  Record<string, unknown>;
  const errors : Array<{ field: string; message: string }>  = [];

  if ( typeof body.event_id !== "number" || !Number.isInteger(body.event_id) ||  body.event_id <= 0
  ) { errors.push({
      field: "event_id",
      message: "Event id must be a positive integer",
    });
  }

  if (
    typeof body.tickets_booked !== "number" ||
    !Number.isInteger(body.tickets_booked) ||
    body.tickets_booked <= 0
  ) {
    errors.push({
      field: "tickets_booked",
      message: "Tickets booked must be a positive integer",
    });
  }

  if (errors.length > 0) {
    throw new AppError(400, "Validation failure", errors);
  }

  const bookingInput: BookEventTicketsInput = {
    event_id: body.event_id as number,
    tickets_booked: body.tickets_booked as number,
  };

  const result = await bookingRepository.createBookingRepository({
    ...bookingInput,
    attendee_id: attendeeId,
  });

  if( result.status === "not_found" ) {
    throw new AppError(404, "Event not found");
  }
  if (result.status === "own_event") {
    throw new AppError(403, "Organizers cannot book their own events");
  }
  if( result.status === "event_passed") {
    throw new AppError(400, "Event has already passed");
  }
  if ( result.status === "insufficient_seats") {
    throw new AppError(400, "Sold out or insufficient seats");
  }

  return result.booking;
};

const getUserBookingsService = async(attendeeId: number) => {

    const result = await bookingRepository.getUserBookingsRepository(attendeeId)

    return result.rows.map((booking) => ({
        id : booking.id,
        event : {
            id : booking.event_id,
            title : booking.event_title,
            date : booking.event_date,
            location : booking.event_location,
        },
        tickets_booked : booking.tickets_booked,
        total_price : booking.total_price,
        status : booking.status,
        created_at : booking.created_at
    }))
}

const cancelBooking = async (rawBookingId: string, attendeeId: number) => {
  if (!/^\d+$/.test(rawBookingId)) {
    throw new AppError(400, "Validation Error", [
      { field: "id", message: "Booking ID must be a valid positive integer" },
    ]);
  }

  const bookingId = Number(rawBookingId);
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, "Validation Error", [
      { field: "id", message: "Booking ID must be a valid positive integer" },
    ]);
  }

  const outcome = await bookingRepository.cancelBookingRepository(
    bookingId,
    attendeeId,
  );

  switch (outcome.status) {
    case "not_found":
      throw new AppError(404, "Booking not found");
    case "forbidden":
      throw new AppError(403, "You are not allowed to cancel this booking");
    case "already_cancelled":
      throw new AppError(409, "Booking is already cancelled");
    case "event_passed":
      throw new AppError(
        400,
        "Cannot cancel booking for an event that has already passed",
      );
    case "cancelled":
      return outcome.booking;
  }
};

export const bookingService = {
  bookEventTicketsService,
  getUserBookingsService,
  cancelBooking,
};