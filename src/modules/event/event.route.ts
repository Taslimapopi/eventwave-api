import { Router } from "express";
import { verifyRole, verifyToken } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import {
  createEvent,
  deleteEvent,
  getAllEvents,
  getEventById,
  updateEvent,
} from "./event.controller";
import { createEventSchema, updateEventSchema } from "./event.validation";

const eventRouter = Router();

eventRouter.get("/", getAllEvents);
eventRouter.get("/:id", getEventById);
eventRouter.post(
  "/",
  verifyToken,
  verifyRole("organizer"),
  validateBody(createEventSchema),
  createEvent,
);

eventRouter.patch(
  "/:id",
  verifyToken,
  verifyRole("organizer"),
  validateBody(updateEventSchema),
  updateEvent,
);
eventRouter.delete("/:id", verifyToken, verifyRole("organizer"), deleteEvent);

export default eventRouter;
