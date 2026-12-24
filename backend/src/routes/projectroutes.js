import express from "express";
import {
  createProject,
  getProjects,
} from "../controllers/projectcontrollers.js";

const router = express.Router();

router.get("/", getProjects);
router.post("/", createProject);

export default router;
