import mongoose from "mongoose";
import { required } from "zod/v4-mini";

const taskSchema = new mongoose.Schema({
    title:{
        type:String ,
        required:true,
        trim : true
    },
    owner :{
        type:String,
        required:true,
        trim:true
    },
    status: {
        type: String,
        enum: ["To Do", "In Progress", "Done"],
        default: "To Do"
    },
    priority: {
        type: String,
        enum: ["Low", "Medium", "High"],
        default: "Medium"
    },
    dueDate: {
        type: Date,
        default: null
    },
    description:{
        type: String,
        required: false,
    },
    userId:{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
});

const Task = mongoose.model("Tasks",taskSchema,"tasks");

export default Task;