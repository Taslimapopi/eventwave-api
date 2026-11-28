import type { RequestHandler } from "express";
import { parseId } from "../../utils/parseId";
import { sendResponse } from "../../utils/sendResponse";
import * as eventService from "./event.service";

export const createEvent: RequestHandler = async (req, res) => {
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

export const updateEvent: RequestHandler = async (req, res) => {
  const event = await eventService.updateEvent(
    parseId(req.params.id),
    req.user!.id,
    req.body,
  );
  sendResponse(res, 200, "Event updated successfully", event);
};

export const deleteEvent: RequestHandler = async (req, res) => {
  await eventService.deleteEvent(parseId(req.params.id), req.user!.id);
  sendResponse(res, 200, "Event deleted successfully", null);
};
