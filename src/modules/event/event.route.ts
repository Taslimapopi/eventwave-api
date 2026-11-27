import { Router } from "express";
import { verifyRole, verifyToken } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import { createEvent, getAllEvents, getEventById } from "./event.controller";
import { createEventSchema } from "./event.validation";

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

export default eventRouter;
