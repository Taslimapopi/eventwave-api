import express from "express";
import globalErrorHandler from "./middleware/error.middleware";
import authRoute from "./modules/auth/auth.route";

const app = express();
app.use(express.json());

app.use("/api/v1/auth", authRoute);

app.get("/", (req, res) => {
  res.send("server started");
});

app.use(globalErrorHandler);

export default app;
