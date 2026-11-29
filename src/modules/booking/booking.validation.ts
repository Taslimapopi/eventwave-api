import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z
    .number()
    .int("Must be an integer")
    .min(1, "Must be at least 1")
    .max(2147483647, "Invalid event id"),
  tickets_booked: z
    .number()
    .int("Must be an integer")
    .min(1, "Must be at least 1"),
});
