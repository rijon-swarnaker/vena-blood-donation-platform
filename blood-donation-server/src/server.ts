
import app from "./app.js";
import { connectToMongoDB } from "./config/db.js";
import env from "./config/env.js";

const PORT = env.PORT || 5000;

const startServer = async () => {
  try {
    // Connect to MongoDB first
    await connectToMongoDB();

    // Start Express server after successful connection
    app.listen(PORT, () => {
      console.log(
        `Server is running on http://localhost:${PORT}`
      );
    });

  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

startServer();
