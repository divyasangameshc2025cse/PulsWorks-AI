import { Router } from "express";
import mongoose from "mongoose";
import { analyzeContent } from "../AI/gemini-test.js";
import { findAccessibleTask } from "../middlewares/taskAccess.js";

const router = Router();

const handleAIError = (error, res, operation) => {
    if (error.code === "AI_NOT_CONFIGURED") {
        return res.status(503).json({ message: error.message });
    }

    console.error(`${operation} failed:`, error.message);
    return res.status(502).json({ message: "The AI request failed. Please try again." });
};

router.post("/analyse", async (req, res) => {
    const content = req.body.content;
    if (typeof content !== "string" || content.trim() === "") {
        return res.status(400).json({ message: "Content is required" });
    }

    try {
        const result = await analyzeContent(content.trim());
        return res.json({ message: "Analysis completed", result });
    } catch (error) {
        return handleAIError(error, res, "AI analysis");
    }
});

router.post("/analyse/:taskId", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.taskId)) {
        return res.status(400).json({ message: "Invalid task ID" });
    }

    let task;
    try {
        task = await findAccessibleTask(req.params.taskId, req.user.userId);
    } catch (error) {
        console.error("Loading task for AI analysis failed:", error.message);
        return res.status(500).json({ message: "Could not load the task for analysis." });
    }

    if (!task) {
        return res.status(404).json({ message: "Task not found" });
    }

    try {
        const result = await analyzeContent(
            `Analyze this task and provide useful insights.\nTitle: ${task.title}\nDescription: ${task.description || "No description provided."}`
        );
        return res.json({ message: "Analysis completed", description: task.description, result });
    } catch (error) {
        return handleAIError(error, res, "AI task analysis");
    }
});

router.post("/summarize/:taskId", async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.taskId)) {
        return res.status(400).json({ message: "Invalid task ID" });
    }

    let task;
    try {
        task = await findAccessibleTask(req.params.taskId, req.user.userId);
    } catch (error) {
        console.error("Loading task for summarization failed:", error.message);
        return res.status(500).json({ message: "Could not load the task for summarization." });
    }

    if (!task) {
        return res.status(404).json({ message: "Task not found" });
    }

    try {
        const summary = await analyzeContent(
            `Summarize this task and its description in 4-6 concise sentences. Preserve the main goal and any important actionable details.\nTitle: ${task.title}\nDescription: ${task.description || "No description provided."}`
        );
        if (typeof summary !== "string" || summary.trim() === "") {
            throw new Error("The AI returned an empty summary.");
        }
        return res.json({ summary: summary.trim() });
    } catch (error) {
        return handleAIError(error, res, "Task summarization");
    }
});

export default router;
