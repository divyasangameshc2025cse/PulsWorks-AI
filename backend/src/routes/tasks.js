import { Router } from "express"
import mongoose from "mongoose"
import Task from "../models/Tasks.js"


const router = Router()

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

router.get("/", (req, res) => {
    Task.find({ userId: req.user.userId }).then((result) => {
        res.json(result);
    }).catch((err) => {
        res.status(400).json({ error: err });
    });
});

router.get("/:id", (req, res) => {
    Task.findById(req.params.id).then((result) => {
        res.json(result)
    }).catch((err) => {
        res.status(400).json({ error: err })
    })
});





router.post("/", (req, res) => {
    console.log(req.body)
    const {
        title,
        description = '',
        status = 'To Do',
        priority = 'Medium',
        dueDate = null,
        owner,
    } = req.body

    Task.insertOne({
        title: title,
        description: description,
        status: status,
        priority: priority,
        dueDate: dueDate,
        owner: owner,
        userId: req.user.userId

    }).then((result) => {
        res.json(result)

    }).catch((err) => {
        console.log(err)
        res.status(400).json({ error: err })
    })
})


// res.json(tasks)
// tasks = [...tasks, {
//     id: nextId++,
//     title: title,
//     description: description,
//     status: status,
//     owner: owner
// }]

router.put("/:id", (req, res) => {
    // const { title, description, status, owner } = req.body
    Task.findByIdAndUpdate(
        req.params.id,
        {$set: req.body},
        {
            returnDocument:"after",
            runValidators:true
        }
    ).then((result)=>{
        if(!result){
            res.status(404).json({message:"Task not found"})
        }

        res.json({message:"Updated Successfuly",updatedTask:result})

    }).catch((err)=>{
        res.status(400).json({error: err})
    })
  
})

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

router.delete("/:id", (req, res) => {
    Task.findByIdAndDelete(req.params.id).then((result) => {
        if (!result) {
            res.status(404).json({ message: "Task not found" })
        }
        res.json({ message: "Deleted Successfuly", deletedTask: result })
    }).catch((err) => {
        res.status(400).json({ error: err })
    })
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