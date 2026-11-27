import app from "./app.js";
import { initDb } from "./config/db.js";
import config from "./config/env.js";

const startServer = async () => {
  try {
    await initDb();
    app.listen(config.port, () => {
      console.log(`server running on port : ${config.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
