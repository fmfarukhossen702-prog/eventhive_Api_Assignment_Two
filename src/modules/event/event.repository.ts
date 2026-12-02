import { pool } from "../../config/db";

import type { CreatedEventRecord, UpdateEventType } from "./event.interface";


const createdEventRepository = async(payload : CreatedEventRecord) => {

    const {
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id,
    } = payload;
    const result = await pool.query(
      `INSERT INTO events (
        title, description, category, date, location, total_seats, available_seats, price, organizer_id
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING  id, title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id, created_at, updated_at`,
      [
        title,
        description,
        category,
        date,
        location,
        total_seats,
        available_seats,
        price,
        organizer_id,
      ],
    ); 
    const createdEvent = result.rows[0];
    if(!createdEvent){throw new Error("Event insert did not return a raw")}
    return createdEvent

}

//TODO: get all event
const getAllEventsRepository = async(search ?: string)=>{

    const result = await pool.query(
      `
  SELECT * FROM events
  WHERE title ILIKE $1
  OR description ILIKE $1
  ORDER BY created_at DESC
  `,
      [`%${search || ""}%`],
    );
    return result.rows
}

//TODO : single get event 
const getSingleEventRepository = async(id : number)=>{

    const result = await pool.query(
      `SELECT
       e.id, e.title, e.description, e.category, e.date, e.location,
       e.total_seats, e.available_seats, e.price, e.organizer_id,
       json_build_object(
         'id', u.id,
         'name', u.name,
         'email', u.email
       ) AS organizer,
       e.created_at, e.updated_at
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
      [id],
    );
    return result.rows[0]
}


//TODO : UPDATE event 
const updateEventRepository = async (
  id: number,
  organizerId: number,
  updates: UpdateEventType,
) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const eventCheck = await client.query(
      "SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id],
    );
    const existingEvent = eventCheck.rows[0];

    if (!existingEvent) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "not_found" as const };
    }

    if (Number(existingEvent.organizer_id) !== organizerId) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "forbidden" as const };
    }

    let sold = 0;

    if (updates.total_seats !== undefined) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id],
      );

      sold = Number(soldResult.rows[0]?.sold ?? 0);

      if (updates.total_seats < sold) {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return { status: "seats_exceeded" as const };
      }
    }

    const fields: (keyof UpdateEventType)[] = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ];

    const values: unknown[] = [];
    const setClauses: string[] = [];

    for (const field of fields) {
      const value = updates[field];

      if (value === undefined) {
        continue;
      }

      values.push(value);
      setClauses.push(`${field} = $${values.length}`);

      if (field === "total_seats") {
        values.push(updates.total_seats! - sold);
        setClauses.push(`available_seats = $${values.length}`);
      }
    }

    setClauses.push("updated_at = NOW()");
    values.push(id, organizerId);

    const result = await client.query(
      `UPDATE events
       SET ${setClauses.join(", ")}
       WHERE id = $${values.length - 1}
         AND organizer_id = $${values.length}
       RETURNING *`,
      values,
    );

    const event = result.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "not_found" as const };
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return { status: "updated" as const, event };
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }
    throw error;
  } finally {
    client.release();
  }
};


//TODO : delete event
const deleteEventRepository = async (id: number, organizerId: number) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    const eventResult = await client.query(
      "SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id],
    );
    const event = eventResult.rows[0];

    if (!event) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "not_found" as const };
    }

    if (Number(event.organizer_id) !== organizerId) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "forbidden" as const };
    }

    const bookingResult = await client.query(
      `SELECT EXISTS (
         SELECT 1 FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'
       ) AS has_confirmed_bookings`,
      [id],
    );

    if (bookingResult.rows[0]?.has_confirmed_bookings) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return { status: "has_confirmed_bookings" as const };
    }

    await client.query("DELETE FROM events WHERE id = $1", [id]);
    await client.query("COMMIT");
    transactionStarted = false;

    return { status: "deleted" as const };
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }
    throw error;
  } finally {
    client.release();
  }
}




export const eventRepository = {
  createdEventRepository,
  getAllEventsRepository,
  getSingleEventRepository,
  updateEventRepository,
  deleteEventRepository,
};