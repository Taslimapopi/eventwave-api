import { Router } from "express";
import { verifyToken } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import {
  bookTickets,
  cancelBooking,
  getMyBookings,
} from "./booking.controller";
import { createBookingSchema } from "./booking.validation";

const router = Router();

router.post("/", verifyToken, validateBody(createBookingSchema), bookTickets);
router.get("/", verifyToken, getMyBookings);
router.patch("/:id/cancel", verifyToken, cancelBooking);

export const bookingRouter = router;
