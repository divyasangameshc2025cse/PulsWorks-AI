import {Router} from "express";
import mongoose from "mongoose";
import Workspace from "../models/workspace.js";
import wsUserMap from "../models/wsUserMap.js";
import User from "../models/User.js";
import requireAuth from "../middlewares/auth.js";

const router = new Router();

router.use(requireAuth);

router.get("/", async (req, res) => {
    try {
        const memberships = await wsUserMap.find({ UserId: req.user.userId }).lean();
        const workspaces = await Workspace.find({
            _id: { $in: memberships.map(({ workspaceId }) => workspaceId) }
        }).lean();
        const roles = new Map(memberships.map(({ workspaceId, role }) => [String(workspaceId), role]));
        return res.json(workspaces.map((workspace) => ({
            ...workspace,
            role: roles.get(String(workspace._id))
        })));
    } catch (error) {
        console.error("Loading workspaces failed:", error);
        return res.status(500).json({ message: "Failed to load workspaces" });
    }
});

router.post("/add", async (req, res) => {
    try {
        const workspaceName = req.body.name ?? req.body.content?.name;
        if (typeof workspaceName !== "string" || !workspaceName.trim()) {
            return res.status(400).json({ message: "Workspace name is required" });
        }

        const result = await Workspace.create({
            name: workspaceName.trim(),
            userId: req.user.userId
        });
        await wsUserMap.create({
            workspaceId: result._id,
            UserId: req.user.userId,
            role: "Admin"
        });
        return res.json({ message: "Workspace created successfully", result });
    } catch (error) {
        console.error("Workspace creation failed:", error);
        return res.status(500).json({ message: "Failed to create workspace" });
    }
});

router.post("/addUser/:workspaceId", async (req, res) => {
    const { email } = req.body;
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId) || typeof email !== "string" || !email.trim()) {
        return res.status(400).json({ message: "A valid workspaceId and user email are required" });
    }

    try {
        const adminMembership = await wsUserMap.findOne({
            workspaceId,
            UserId: req.user.userId,
            role: "Admin"
        });
        if (!adminMembership) {
            return res.status(403).json({ message: "Only workspace admins can add users" });
        }

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        if (!user) {
            return res.status(404).json({ message: "No account exists with that email" });
        }

        const existingMembership = await wsUserMap.findOne({ workspaceId, UserId: user._id });
        if (existingMembership) {
            return res.status(409).json({ message: "That user is already a workspace member" });
        }

        const result = await wsUserMap.create({ workspaceId, UserId: user._id, role: "Member" });
        return res.json({ message: "User added to workspace successfully", result });
    } catch (error) {
        console.error("Adding user to workspace failed:", error);
        return res.status(500).json({ message: "Failed to add user to workspace" });
    }
});

router.get("/:workspaceId/members", async (req, res) => {
    const { workspaceId } = req.params;
    if (!mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "Invalid workspace ID" });
    }

    try {
        const membership = await wsUserMap.findOne({ workspaceId, UserId: req.user.userId });
        if (!membership) {
            return res.status(404).json({ message: "Workspace not found" });
        }

        const members = await wsUserMap.find({ workspaceId })
            .populate("UserId", "name email")
            .lean();
        return res.json(members.map(({ UserId, role }) => ({ ...UserId, role })));
    } catch (error) {
        console.error("Loading workspace members failed:", error);
        return res.status(500).json({ message: "Failed to load workspace members" });
    }
});

export default router;
 



