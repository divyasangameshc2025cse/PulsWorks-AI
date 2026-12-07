import { Router } from "express"
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import Task from "../models/Tasks.js";
import { findAccessibleTask, isWorkspaceMember } from "../middlewares/taskAccess.js";


const router = Router()
const hasCloudinaryConfig = () => [
    process.env.CLOUDINARY_CLOUD_NAME,
    process.env.CLOUDINARY_API_KEY,
    process.env.CLOUDINARY_API_SECRET
].every((setting) => Boolean(setting?.trim()));

const configureCloudinary = () => {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    });
};

const imageUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, callback) => {
        if (file.mimetype.startsWith("image/")) {
            callback(null, true);
            return;
        }
        callback(new Error("Only image files are allowed"));
    }
});

const parseImageUpload = (req, res, next) => {
    imageUpload.single("image")(req, res, (error) => {
        if (!error) {
            next();
            return;
        }

        const message = error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE"
            ? "Image must be 5 MB or smaller"
            : error.message;
        res.status(400).json({ message });
    });
};

const uploadToCloudinary = (file) => new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
        { folder: "pulseworks/tasks", resource_type: "image" },
        (error, result) => {
            if (error) {
                reject(error);
                return;
            }
            resolve(result);
        }
    );
    stream.end(file.buffer);
});

// let tasks = [{
//     id: 1,
//     title: "Study JS",
//     description: "",
//     status: "todo",
//     owner: "Alex"
// }, {
//     id: 2,
//     title: "Create Frontend Modules",
//     description: "",
//     status: 'todo',
//     owner: 'Alex'
// }]
// let nextId = 3

router.get("/", async (req, res) => {
    try {
        let filter;
        if (req.query.workspaceId) {
            if (!mongoose.isValidObjectId(req.query.workspaceId)) {
                return res.status(400).json({ message: "Invalid workspace ID" });
            }
            if (!await isWorkspaceMember(req.query.workspaceId, req.user.userId)) {
                return res.status(403).json({ message: "You are not a member of this workspace" });
            }
            filter = { workspace: req.query.workspaceId };
        } else {
            filter = { userId: req.user.userId, workspace: null };
        }

        return res.json(await Task.find(filter));
    } catch (error) {
        console.error("Loading tasks failed:", error);
        return res.status(500).json({ message: "Failed to load tasks" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const result = await findAccessibleTask(req.params.id, req.user.userId);
        if (!result) {
            return res.status(404).json({ message: "Task not found" });
        }
        return res.json(result);
    } catch (error) {
        console.error("Loading task failed:", error);
        return res.status(500).json({ message: "Failed to load task" });
    }
});

router.post("/:id/images", parseImageUpload, async (req, res) => {
    let task;
    try {
        task = await findAccessibleTask(req.params.id, req.user.userId);
    } catch (error) {
        console.error("Finding task for image upload failed:", error.message);
        return res.status(500).json({ message: "Could not load the task for image upload." });
    }

    if (!task) {
        return res.status(404).json({ message: "Task not found" });
    }

    if (!req.file) {
        return res.status(400).json({ message: "Choose an image to upload" });
    }

    if (!hasCloudinaryConfig()) {
        return res.status(503).json({ message: "Image uploads are not configured. Set the Cloudinary environment variables." });
    }

    configureCloudinary();

    let uploadedImage;
    try {
        uploadedImage = await uploadToCloudinary(req.file);
    } catch (error) {
        console.error("Cloudinary image upload failed:", error.message);
        return res.status(502).json({ message: "Image upload failed. Check the Cloudinary settings and try again." });
    }

    task.images.push({
        url: uploadedImage.secure_url,
        publicId: uploadedImage.public_id,
        originalName: req.file.originalname
    });

    try {
        await task.save();
    } catch (error) {
        try {
            await cloudinary.uploader.destroy(uploadedImage.public_id);
        } catch (cleanupError) {
            console.error("Cloudinary image cleanup failed:", cleanupError.message);
        }
        console.error("Saving task image failed:", error.message);
        return res.status(500).json({ message: "Image uploaded but could not be attached to the task." });
    }

    return res.json(task);
});

const createTask = async (req, res) => {
    const { title, description = "", status = "To Do", priority = "Medium", dueDate = null, owner } = req.body;
    const { workspaceId } = req.body;

    if (workspaceId && !mongoose.isValidObjectId(workspaceId)) {
        return res.status(400).json({ message: "Invalid workspace ID" });
    }
    try {
        if (workspaceId && !await isWorkspaceMember(workspaceId, req.user.userId)) {
            return res.status(403).json({ message: "You are not a member of this workspace" });
        }

        const task = await Task.create({
            title,
            description,
            status,
            priority,
            dueDate,
            owner,
            userId: req.user.userId,
            ...(workspaceId ? { workspace: workspaceId } : {})
        });
        return res.status(201).json(task);
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("Creating task failed:", error);
        return res.status(500).json({ message: "Failed to create task" });
    }
};

router.post("/weTask", createTask);

router.delete("/:id/images/:imageId", async (req, res) => {
    let task;
    try {
        task = await findAccessibleTask(req.params.id, req.user.userId);
    } catch (error) {
        console.error("Finding task for image deletion failed:", error.message);
        return res.status(500).json({ message: "Could not load the task for image deletion." });
    }

    if (!task) {
        return res.status(404).json({ message: "Task not found" });
    }

    if (!hasCloudinaryConfig()) {
        return res.status(503).json({ message: "Image uploads are not configured. Set the Cloudinary environment variables." });
    }

    const image = task.images.id(req.params.imageId);
    if (!image) {
        return res.status(404).json({ message: "Task image not found" });
    }

    configureCloudinary();
    try {
        const result = await cloudinary.uploader.destroy(image.publicId, { resource_type: "image" });
        if (result.result !== "ok" && result.result !== "not found") {
            throw new Error("Cloudinary did not confirm image deletion");
        }
    } catch (error) {
        console.error("Cloudinary image deletion failed:", error.message);
        return res.status(502).json({ message: "Could not delete the image from storage. Try again." });
    }

    task.images.pull(image._id);
    try {
        await task.save();
    } catch (error) {
        console.error("Saving task after image deletion failed:", error.message);
        return res.status(500).json({ message: "The image was removed from storage, but the task could not be updated." });
    }


    return res.json(task);
});





router.post("/", createTask);


// res.json(tasks)
// tasks = [...tasks, {
//     id: nextId++,
//     title: title,
//     description: description,
//     status: status,
//     owner: owner
// }]

router.put("/:id", async (req, res) => {
    try {
        const task = await findAccessibleTask(req.params.id, req.user.userId);
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }

        const allowedFields = ["title", "description", "status", "priority", "dueDate", "owner"];
        for (const field of allowedFields) {
            if (Object.hasOwn(req.body, field)) {
                task.set(field, req.body[field]);
            }
        }
        const updatedTask = await task.save();
        return res.json({ message: "Updated Successfully", updatedTask });
    } catch (error) {
        return res.status(400).json({ message: error.message });
    }
});

// let updatedTask = {}
// tasks = tasks.map((el) => {
//     if (el.id === Number(req.params.id)) {
//         updatedTask = {
//             id: el.id,
//             title: title || el.title,
//             description: description || el.description,
//             status: status || el.status,
//             owner: owner || el.owner
//         }
//         return updatedTask
//     } else {
//         return el
//     }
// }
// )
// res.json({
//     message: "task updated",
//     updatedTask: updatedTask
// })

router.delete("/:id", async (req, res) => {
    try {
        const task = await findAccessibleTask(req.params.id, req.user.userId);
        if (!task) {
            return res.status(404).json({ message: "Task not found" });
        }
        await task.deleteOne();
        return res.json({ message: "Deleted Successfully", deletedTask: task });
    } catch (error) {
        console.error("Deleting task failed:", error);
        return res.status(500).json({ message: "Failed to delete task" });
    }
})
//  const task = tasks.find((el) => el.id === Number(req.params.id))
// if(!task){
//     return res.status(404).json({message : "task not found"})
// }
// const remaining = tasks.filter((el) => { return el.id !== Number(req.params.id) })
// tasks = remaining
// res.json({
//     message: "Successfully deleted",
//     tasks: tasks
// })




export default router