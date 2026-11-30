import express from "express";
import globalErrorHandler from "./middleware/error.middleware";
import authRoute from "./modules/auth/auth.route";
import eventRouter from "./modules/event/event.route";
import { bookingRouter } from "./modules/booking/booking.route";

const app = express();
app.use(express.json());

app.use("/api/v1/auth", authRoute);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

app.get("/", (req, res) => {
  res.send("server started");
});

app.use(globalErrorHandler);

export default app;
