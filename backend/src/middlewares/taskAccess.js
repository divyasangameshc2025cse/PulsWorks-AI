import mongoose from "mongoose";
import Task from "../models/Tasks.js";
import wsUserMap from "../models/wsUserMap.js";

export const isWorkspaceMember = (workspaceId, userId) => wsUserMap.exists({
    workspaceId,
    UserId: userId
});

export const findAccessibleTask = async (taskId, userId) => {
    if (!mongoose.isValidObjectId(taskId)) {
        return null;
    }

    const task = await Task.findById(taskId);
    if (!task) {
        return null;
    }

    if (task.workspace) {
        return await isWorkspaceMember(task.workspace, userId) ? task : null;
    }

    return String(task.userId) === String(userId) ? task : null;
};
