import express from "express";
import tasksRouter from "./routes/tasks.js"
import usersRouter from "./routes/users.js"
import cors from "cors"
import mongoose from "mongoose";
import authRouter from "./routes/auth.js"
import aiRouter from "./routes/ai.js";
import requireAuth from "./middlewares/auth.js";
import aiLimiter from "./middlewares/rate-limit.js";
const app= express()


app.use(express.json());
app.use(cors())

app.use('/api/users',usersRouter);
app.use("/api/auth",authRouter);
app.use("/api/tasks", requireAuth, tasksRouter);
app.use("/api/ai", requireAuth, aiLimiter, aiRouter);

// app.listen(3000,()=>{
//     console.log("API running at http://localhost:3000")
// })

app.get("/api/health",(req,res)=> {
res.json({
    application: "Pulseworks Ai",
    Status: "running" 
});
});

app.get("/api/empty",(req,res)=> {
res.json({
    application: "Pulseworks Ai",
    Status: "running", 
    Info : "Dummy Api"
});
});

app.use((req,res, next)=>{
    console.log("recieved:",req.method,req.path)
    next();
});

//MongoDB connection

mongoose.connect(process.env.MONGO_URL).then(()=>{
    console.log("MongoDB Connected");
    app.listen(3000, () => {
        console.log("API running at http://localhost:3000")
    });
    
}).catch((error) => {
    console.error("Couldnot start the application : ", error.message);
    process.exit(1);
})
