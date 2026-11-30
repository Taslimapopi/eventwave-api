import { withTransaction } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { findEventByIdForUpdate } from "../event/event.repository";
import {
  decrementEventSeats,
  findBookingByIdForUpdate,
  findBookingsByAttendee,
  incrementEventSeats,
  insertBooking,
  markBookingCancelled,
} from "./booking.repository ";

export const bookTickets = async (
  userId: number,
  data: { event_id: number; tickets_booked: number },
) => {
  return withTransaction(async (client) => {
    // lock: onno kew ei event er seat ek shathe change korte parbe na
    const event = await findEventByIdForUpdate(client, data.event_id);

    if (!event) throw new AppError("Event not found", 404);
    if (event.organizer_id === userId) {
      throw new AppError(
        "Organizers cannot book tickets for their own events",
        403,
      );
    }
    if (new Date(event.date) <= new Date()) {
      throw new AppError("Event has already passed", 400);
    }
    if (event.available_seats < data.tickets_booked) {
      throw new AppError("Insufficient available seats for this event", 400);
    }

    await decrementEventSeats(client, event.id, data.tickets_booked);
    return insertBooking(
      client,
      event.id,
      userId,
      data.tickets_booked,
      event.price,
    );
  });
};

export const getMyBookings = async (userId: number) => {
  const rows = await findBookingsByAttendee(userId);
  return rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

export const cancelBooking = async (bookingId: number, userId: number) => {
  return withTransaction(async (client) => {
    const booking = await findBookingByIdForUpdate(client, bookingId);
    if (!booking) throw new AppError("Booking not found", 404);
    if (booking.attendee_id !== userId) {
      throw new AppError("You are not allowed to cancel this booking", 403);
    }
    if (booking.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 409);
    }

    const event = await findEventByIdForUpdate(client, booking.event_id);
    if (!event) throw new AppError("Event not found", 404);
    if (new Date(event.date) <= new Date()) {
      throw new AppError(
        "Booking cannot be cancelled after the event has started",
        400,
      );
    }

    const cancelled = await markBookingCancelled(client, bookingId);
    await incrementEventSeats(client, event.id, booking.tickets_booked);
    return cancelled;
  });
};
