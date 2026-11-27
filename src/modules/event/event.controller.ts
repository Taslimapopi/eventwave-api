import type { RequestHandler } from "express";
import { parseId } from "../../utils/parseId";
import { sendResponse } from "../../utils/sendResponse";
import * as eventService from "./event.service";

export const createEvent: RequestHandler = async (req, res) => {
  // verifyToken age cholse, tai req.user ache. Organizer id TOKEN theke, body theke na
  const event = await eventService.createEvent(req.user!.id, req.body);
  sendResponse(res, 201, "Event created successfully", event);
};

export const getAllEvents: RequestHandler = async (req, res) => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";
  const events = await eventService.getAllEvents(search || null);
  sendResponse(res, 200, "Events retrieved successfully", events);
};

export const getEventById: RequestHandler = async (req, res) => {
  const event = await eventService.getEventById(parseId(req.params.id));
  sendResponse(res, 200, "Event retrieved successfully", event);
};
