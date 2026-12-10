import { io } from "socket.io-client";

const socket = io(import.meta.env.VITE_SOCKET_URL || "https://pulsworks-ai.onrender.com", {
    autoConnect: false
});

export const connectSocket = (token) => {
    socket.auth = { token };
    if (!socket.connected) {
        socket.connect();
    }
};

export const disconnectSocket = () => {
    socket.disconnect();
};

export default socket;