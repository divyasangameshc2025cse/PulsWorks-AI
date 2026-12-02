import { useState } from "react";
import { Navigate, Outlet } from "react-router";
import Sidebar from "./components/Sidebar.jsx";


const App = () => {
    const [isActivityOpen, setIsActivityOpen] = useState(false);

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