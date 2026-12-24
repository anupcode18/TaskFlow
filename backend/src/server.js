import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import taskRoutes from "./routes/taskroutes.js";
import projectRoutes from "./routes/projectroutes.js";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/tasks", taskRoutes);
app.use("/api/projects", projectRoutes);

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
  res.send("TaskFlow API is running!");
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
};

startServer();
