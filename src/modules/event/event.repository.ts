import type { PoolClient } from "pg";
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

export const findEventByIdForUpdate = async (
  client: PoolClient,
  id: number,
) => {
  const result = await client.query<EventRow>(
    "SELECT * FROM events WHERE id = $1 FOR UPDATE",
    [id],
  );
  return result.rows[0];
};

export const countConfirmedTickets = async (
  client: PoolClient,
  eventId: number,
) => {
  const result = await client.query<{ sold: number }>(
    `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );
  return result.rows[0]!.sold;
};

export const countConfirmedBookings = async (
  client: PoolClient,
  eventId: number,
) => {
  const result = await client.query<{ count: number }>(
    `SELECT COUNT(*)::int AS count
     FROM bookings
     WHERE event_id = $1 AND status = 'confirmed'`,
    [eventId],
  );
  return result.rows[0]!.count;
};

const UPDATABLE_COLUMNS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "available_seats",
  "price",
] as const;

type UpdatableColumn = (typeof UPDATABLE_COLUMNS)[number];
export type EventUpdateFields = Partial<
  Record<UpdatableColumn, string | number>
>;

export const updateEventById = async (
  client: PoolClient,
  id: number,
  fields: EventUpdateFields,
) => {
  const entries = UPDATABLE_COLUMNS.flatMap((column) => {
    const value = fields[column];
    return value === undefined ? [] : [[column, value] as const];
  });

  const setClause = entries
    .map(([column], index) => `${column} = $${index + 1}`)
    .join(", ");
  const values = entries.map(([, value]) => value);

  const result = await client.query<EventRow>(
    `UPDATE events
     SET ${setClause}, updated_at = NOW()
     WHERE id = $${values.length + 1}
     RETURNING *`,
    [...values, id],
  );
  return result.rows[0];
};

export const deleteEventById = async (client: PoolClient, id: number) => {
  await client.query("DELETE FROM events WHERE id = $1", [id]);
};
