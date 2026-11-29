import type { PoolClient } from "pg";
import { pool } from "../../config/db";
import type { BookingRow, BookingWithEventRow } from "./booking.interface";

export const insertBooking = async (
  client: PoolClient,
  eventId: number,
  attendeeId: number,
  tickets: number,
  eventPrice: string,
) => {
  const result = await client.query<BookingRow>(
    `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
     VALUES ($1, $2, $3::int, $4::numeric * $3::int)
     RETURNING *`,
    [eventId, attendeeId, tickets, eventPrice],
  );
  return result.rows[0];
};

export const decrementEventSeats = async (
  client: PoolClient,
  eventId: number,
  tickets: number,
) => {
  await client.query(
    `UPDATE events
     SET available_seats = available_seats - $1, updated_at = NOW()
     WHERE id = $2`,
    [tickets, eventId],
  );
};

export const incrementEventSeats = async (
  client: PoolClient,
  eventId: number,
  tickets: number,
) => {
  await client.query(
    `UPDATE events
     SET available_seats = available_seats + $1, updated_at = NOW()
     WHERE id = $2`,
    [tickets, eventId],
  );
};

export const findBookingByIdForUpdate = async (
  client: PoolClient,
  id: number,
) => {
  const result = await client.query<BookingRow>(
    "SELECT * FROM bookings WHERE id = $1 FOR UPDATE",
    [id],
  );
  return result.rows[0];
};

export const markBookingCancelled = async (client: PoolClient, id: number) => {
  const result = await client.query<BookingRow>(
    `UPDATE bookings
     SET status = 'cancelled', updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [id],
  );
  return result.rows[0];
};

export const findBookingsByAttendee = async (attendeeId: number) => {
  const result = await pool.query<BookingWithEventRow>(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [attendeeId],
  );
  return result.rows;
};
