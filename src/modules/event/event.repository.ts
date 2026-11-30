import { pool } from "../../config/db";

import type { CreatedEventRecord } from "./event.interface";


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

export const eventRepository = {
  createdEventRepository,
  getAllEventsRepository,
  getSingleEventRepository,
};