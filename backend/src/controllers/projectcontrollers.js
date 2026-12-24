import Project from "../models/project.js";

export const getProjects = async (_req, res) => {
  try {
    const projects = await Project.find().sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const createProject = async (req, res) => {
  try {
    const { name, description } = req.body ?? {};
    const project = await Project.create({ name, description });

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: project,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};
