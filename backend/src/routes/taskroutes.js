import express from "express";
import { createTask } from "../controllers/taskcontrollers.js";

const router = express.Router();

// Create task
router.post("/", createTask);

export default router;