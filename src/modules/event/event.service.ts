import { AppError } from "../../utils/AppError";
import {
  findAllEvents,
  findEventWithOrganizer,
  insertEvent,
} from "./event.repository";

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
