import type { RequestHandler } from "express";
import { parseId } from "../../utils/parseId";
import { sendResponse } from "../../utils/sendResponse";
import * as bookingService from "./booking.service";

export const bookTickets: RequestHandler = async (req, res) => {
  const booking = await bookingService.bookTickets(req.user!.id, req.body);
  sendResponse(res, 201, "Tickets booked successfully", booking);
};

export const getMyBookings: RequestHandler = async (req, res) => {
  const bookings = await bookingService.getMyBookings(req.user!.id);
  sendResponse(res, 200, "Bookings retrieved successfully", bookings);
};

export const cancelBooking: RequestHandler = async (req, res) => {
  const booking = await bookingService.cancelBooking(
    parseId(req.params.id),
    req.user!.id,
  );
  sendResponse(res, 200, "Booking cancelled successfully", booking);
};
