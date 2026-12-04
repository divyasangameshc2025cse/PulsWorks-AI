import {Router} from "express";
import Workspace from "../models/workspace.js";
import wsUserMap from "../models/wsUserMap.js";

const router = new Router();

router.post("/add", async (req, res) => {
    const content = req.body.content;
    let workspaceName = content?.name;
    let result = await Workspace.create({ name: workspaceName,userId: userId });
    if(result){
        let Mapresult = await wsUserMap.create({ workspaceId: result._id, userId: userId });
        if(Mapresult){
            res.json({ message: "Workspace created successfully", result });
        }
    }
    res.status(400).json({ message: "Failed to create workspace" });
});

export default router;
 



