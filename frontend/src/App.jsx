import { useEffect, useState } from "react";
import { Navigate, Outlet } from "react-router";
import Sidebar from "./components/Sidebar.jsx";
import { connectSocket, disconnectSocket } from "./socket.js";


const App = () => {
    const [isActivityOpen, setIsActivityOpen] = useState(false);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (sessionStorage.getItem("isAuthenticated") !== "true" || !token) {
            disconnectSocket();
            return;
        }

        connectSocket(token);
        return disconnectSocket;
    }, []);

    if (sessionStorage.getItem("isAuthenticated") !== "true") {
        return <Navigate to="/login" replace />;
    }

    return (
        <Sidebar
            isActivityOpen={isActivityOpen}
            onToggleActivity={() => setIsActivityOpen((isOpen) => !isOpen)}
        >
            <Outlet context={{ isActivityOpen }} />
        </Sidebar>
    );
};

export default App;