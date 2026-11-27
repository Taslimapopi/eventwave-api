import { pool } from "../../config/db";
import type { EventRow, EventWithOrganizerRow } from "./event.interface";

export const insertEvent = async (
  organizerId: number,
  data: {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
  },
) => {
  const result = await pool.query<EventRow>(
    `INSERT INTO events
       (title, description, category, date, location,
        total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING *`,
    [
      data.title,
      data.description,
      data.category,
      data.date,
      data.location,
      data.total_seats,
      data.price,
      organizerId,
    ],
  );
  return result.rows[0];
};

export const findAllEvents = async (search: string | null) => {
  const result = await pool.query<EventRow>(
    `SELECT * FROM events
     WHERE ($1::text IS NULL OR title ILIKE $1 OR description ILIKE $1)
     ORDER BY created_at DESC, id DESC`,
    [search ? `%${search}%` : null],
  );
  return result.rows;
};

export const findEventWithOrganizer = async (id: number) => {
  const result = await pool.query<EventWithOrganizerRow>(
    `SELECT e.*, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id],
  );
  return result.rows[0];
};
