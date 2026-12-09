import { isValid } from "zod/v3";

const workspaceHandler = (io) => {
    const joinRoom = async (userId, workspaceId) => {
        const isValid = await Map.findById({userId: userId, workspaceId: workspaceId});
    }
    io.in(`user${userId}`).socketsJoin(`workspace${workspaceId}`);
}
const leaveRoom = (userId, workspaceId) => {
    io.in(`user${userId}`).socketsLeave(`workspace${workspaceId}`);
    if(isValid){
        return new Error("Invalid workspace");
    }
    io.in(`user${userId}`).socketsLeave(`workspace${workspaceId}`);``
}

broadCastEvent = (userId, workspaceId, eventType, metadata) =>{
    io.to(`workspace${workspaceId}`).emit(eventType, metadata);

}

return {
    joinRoom,
    leaveRoom,
    broadCastEvent

}

export default workspaceHandler;