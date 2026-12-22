import "dotenv/config";
import express from "express";
import connectDB from "./config/db.js";
import taskRoutes from "./routes/taskroutes.js";

const app = express();

app.use(express.json());

app.use("/api/tasks", taskRoutes);

const PORT = process.env.PORT || 3000;

app.get("/", (req, res) => {
    res.send("TaskFlow API is running!");
});

const startServer = async () => {
    await connectDB();

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
};

startServer();