export default function registerSocketHandlers(io) {
    io.on("connection", (socket) => {
        console.log("A user connected", socket.id);

        socket.on("send_message", (data) => {
            console.log("Received message:", data);
            socket.emit("receive_message", {
                response: "Message received successfully",
                data
            });
        });


        socket.on("join_room", (roomId) => {
            socket.emit("receive_message", { roomId, response: `You have joined room ${roomId}` });
            if(roomId) {
                socket.join(roomId);
                // console.log(`User ${socket.id} joined room ${socket.rooms}`);
                console.log("Added to room:", socket.rooms);
            }
        });

        socket.on("disconnect", () => {
            console.log("A user disconnected", socket.id);
        });
    });
}

