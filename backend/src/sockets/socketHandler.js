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

        socket.on("disconnect", () => {
            console.log("A user disconnected", socket.id);
        });


    });
}

