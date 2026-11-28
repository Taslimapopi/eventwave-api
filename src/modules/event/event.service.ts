import { AppError } from "../../utils/AppError";
import {
  countConfirmedBookings,
  countConfirmedTickets,
  deleteEventById,
  findAllEvents,
  findEventByIdForUpdate,
  findEventWithOrganizer,
  insertEvent,
  updateEventById,
  type EventUpdateFields,
} from "./event.repository";
import { withTransaction } from "../../config/db";
import type { UpdateEventInput } from "./event.validation";

export const createEvent = async (
  organizerId: number,
  data: Parameters<typeof insertEvent>[1],
) => {
  return insertEvent(organizerId, data);
};

export const getAllEvents = async (search: string | null) => {
  return findAllEvents(search);
};

export const getEventById = async (id: number) => {
  const row = await findEventWithOrganizer(id);
  if (!row) throw new AppError("Event not found", 404);

  const { organizer_name, organizer_email, ...event } = row;
  return {
    ...event,
    organizer: {
      id: event.organizer_id,
      name: organizer_name,
      email: organizer_email,
    },
  };
};

export const updateEvent = async (
  eventId: number,
  userId: number,
  data: UpdateEventInput,
) => {
  return withTransaction(async (client) => {
    const event = await findEventByIdForUpdate(client, eventId);
    if (!event) throw new AppError("Event not found", 404);
    if (event.organizer_id !== userId) {
      throw new AppError("You are not allowed to update this event", 403);
    }

    const fields: EventUpdateFields = { ...data };

    if (data.total_seats !== undefined) {
      const sold = await countConfirmedTickets(client, eventId);
      const available = data.total_seats - sold;
      if (available < 0) {
        throw new AppError(
          "total_seats cannot be lower than tickets already sold",
          400,
        );
      }
      fields.available_seats = available;
    }

    return updateEventById(client, eventId, fields);
  });
};

export const deleteEvent = async (eventId: number, userId: number) => {
  return withTransaction(async (client) => {
    const event = await findEventByIdForUpdate(client, eventId);
    if (!event) throw new AppError("Event not found", 404);
    if (event.organizer_id !== userId) {
      throw new AppError("You are not allowed to delete this event", 403);
    }

    const confirmed = await countConfirmedBookings(client, eventId);
    if (confirmed > 0) {
      throw new AppError("Cannot delete an event with confirmed bookings", 400);
    }

    await deleteEventById(client, eventId);
    return null;
  });
};
