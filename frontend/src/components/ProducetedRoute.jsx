import { Outlet } from "react-router";


const ProtectedRoute = () => {
    const location = useLocation();
    const isAuthenticated = localStorage.getItem("token");

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location }} />;
    }

    return <Outlet/>
};

export default ProtectedRoute;
