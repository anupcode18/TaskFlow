import Task from "../models/task.js";
import Project from "../models/project.js";
import mongoose from "mongoose";

// Create a task
export const createTask = async (req, res) => {
  try {
    const { title, description, priority, project, dueDate } = req.body ?? {};

    if (
      project !== undefined &&
      project !== null &&
      project !== "" &&
      (typeof project !== "string" || !mongoose.isValidObjectId(project))
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    if (
      project &&
      !(await Project.exists({ _id: project }))
    ) {
      return res.status(400).json({
        success: false,
        message: "Project not found",
      });
    }

    const task = await Task.create({
      title,
      description,
      priority,
      project: project || null,
      dueDate: dueDate || null,
    });
    await task.populate("project", "name");

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: task,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Get all tasks
export const getTasks = async (req, res) => {
  try {
    const tasks = await Task.find()
      .populate("project", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// Get one task
export const getTaskById = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).populate("project", "name");

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    res.status(200).json({
      success: true,
      data: task,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid task ID",
    });
  }
};

// Update a task
export const updateTask = async (req, res) => {
  try {
    const allowedFields = [
      "title",
      "description",
      "priority",
      "status",
      "project",
      "dueDate",
    ];

    const updateData = Object.fromEntries(
      Object.entries(req.body ?? {}).filter(
        ([key, value]) => allowedFields.includes(key) && value !== undefined,
      ),
    );

    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    if (Object.prototype.hasOwnProperty.call(updateData, "project")) {
      if (updateData.project === "") {
        updateData.project = null;
      } else if (
        updateData.project !== null &&
        (typeof updateData.project !== "string" ||
          !mongoose.isValidObjectId(updateData.project))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid project ID",
        });
      }

      if (
        updateData.project &&
        !(await Project.exists({ _id: updateData.project }))
      ) {
        return res.status(400).json({
          success: false,
          message: "Project not found",
        });
      }
    }

    const updatedTask = await Task.findByIdAndUpdate(
      req.params.id,
      { $set: updateData },
      {
        new: true,
        runValidators: true,
      },
    ).populate("project", "name");

    if (!updatedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: updatedTask,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: error.message,
    });
  }
};

// Delete a task
export const deleteTask = async (req, res) => {
  try {
    const deletedTask = await Task.findByIdAndDelete(req.params.id);

    if (!deletedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
      data: deletedTask,
    });
  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Invalid task ID",
    });
  }
};
