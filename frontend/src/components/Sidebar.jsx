import { NavLink, useNavigate } from "react-router";

const Sidebar = ({ children, isActivityOpen, onToggleActivity }) => {
    const navigate = useNavigate();

    const handleLogout = () => {
        localStorage.removeItem("token");
        sessionStorage.removeItem("isAuthenticated");
        sessionStorage.removeItem("currentUserEmail");
        navigate("/login", { replace: true });
    };

    return (
        <div className="app-shell">
            <header className="topbar">
                <NavLink className="brand" to="/home">PulseWorks</NavLink>
                <input className="global-search" type="search" placeholder="Search" aria-label="Search" />
                <button
                    className="header-icon"
                    type="button"
                    aria-label="Toggle activity feed"
                    aria-expanded={isActivityOpen}
                    aria-controls="activity-panel"
                    onClick={onToggleActivity}
                >
                    <svg
                        aria-hidden="true"
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                    >
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
                        <path d="M10 21h4" />
                    </svg>
                </button>
                <span className="avatar" aria-label="User profile" />
            </header>
            <div className="workspace">
                <aside className="sidebar">
                    <nav className="sidebar-nav" aria-label="Main navigation">
                        <NavLink to="/tasks" className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>Tasks</NavLink>
                        <NavLink to="/home" className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>Overview</NavLink>
                        <NavLink to="/users" className={({ isActive }) => `sidebar-link${isActive ? " active" : ""}`}>People</NavLink>
                        <button className="sidebar-link" type="button" onClick={handleLogout}>Log out</button>
                    </nav>
                </aside>
                <main className="main-content">{children}</main>
            </div>
        </div>
    );
};

export default Sidebar;
