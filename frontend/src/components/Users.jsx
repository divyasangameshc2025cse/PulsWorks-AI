import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link } from "react-router";
import api from "../api.js";

const userSchema = z.object({
    name: z.string().min(1, "Name is required"),
    username: z.string().min(1, "Username is required"),
    email: z.string().email("Enter a valid email"),
});

const Users = () => {
    const [users, setUsers] = useState([]);
    const [editingUser, setEditingUser] = useState(null);
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        defaultValues: { name: "", username: "", email: "" },
        resolver: zodResolver(userSchema),
    });

    useEffect(() => {
        api.get("/users").then((response) => setUsers(response.data));
    }, []);

    const handleAddUser = (values) => {
        if (editingUser) {
            api.put(`/users/${editingUser.id}`, values).then((response) => {
                setUsers(users.map((user) =>
                    user.id === editingUser.id ? response.data.updatedUser : user
                ));
                setEditingUser(null);
                reset();
            });
        } else {
            api.post("/users", values).then((response) => {
                setUsers(response.data);
                reset();
            });
        }
    };

    const handleEditUser = (id) => {
        api.get(`/users/${id}`).then((response) => {
            setEditingUser(response.data);
            reset({
                name: response.data.name ?? "",
                username: response.data.username ?? "",
                email: response.data.email ?? "",
            });
        });
    };

    const handleDeleteUser = (id) => {
        api.delete(`/users/${id}`).then((response) => {
            setUsers(response.data.users);
        });
    };

    return (
        <div className="users-page">
            <header className="users-heading">
                <div>
                    <h1>Users</h1>
                    <p className="users-subtitle">Manage people on your team.</p>
                </div>
                <span className="users-count">{users.length} {users.length === 1 ? "member" : "members"}</span>
            </header>

            <section className="users-form-panel" aria-labelledby="users-form-title">
                <div className="users-panel-heading">
                    <h2 id="users-form-title">{editingUser ? "Update user" : "Add a user"}</h2>
                    <p>{editingUser ? "Make changes to this member's details." : "Create a profile for someone on your team."}</p>
                </div>
                <form className="users-form" onSubmit={handleSubmit(handleAddUser)}>
                    <label className="users-field">
                        Name
                        <input {...register("name")} type="text" autoComplete="name" placeholder="Enter full name" />
                        {errors.name && <span className="field-error" role="alert">{errors.name.message}</span>}
                    </label>
                    <label className="users-field">
                        Username
                        <input {...register("username")} type="text" autoComplete="username" placeholder="Choose a username" />
                        {errors.username && <span className="field-error" role="alert">{errors.username.message}</span>}
                    </label>
                    <label className="users-field">
                        Email
                        <input {...register("email")} type="email" autoComplete="email" placeholder="name@example.com" />
                        {errors.email && <span className="field-error" role="alert">{errors.email.message}</span>}
                    </label>
                    <div className="users-form-actions">
                        {editingUser && (
                            <button
                                onClick={() => {
                                    setEditingUser(null);
                                    reset();
                                }}
                                type="button"
                                className="users-button users-button-secondary"
                            >
                                Cancel
                            </button>
                        )}
                        <button type="submit" className="primary-button">
                            {editingUser ? "Save changes" : "Add user"}
                        </button>
                    </div>
                </form>
            </section>

            <section className="users-list-section" aria-labelledby="users-list-title">
                <div className="users-list-heading">
                    <div>
                        <h2 id="users-list-title">Team members</h2>
                        <p>People on your team.</p>
                    </div>
                    <span>{users.length}</span>
                </div>
                <div className="users-grid">
                    {users.map((user) => (
                        <article className="user-card" key={user.id}>
                            <div className="user-card-heading">
                                <span className="user-avatar" aria-hidden="true">
                                    {user.name?.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || "U"}
                                </span>
                                <div className="user-card-identity">
                                    <h3>{user.name}</h3>
                                    <p>@{user.username}</p>
                                </div>
                            </div>
                            <a className="user-card-email" href={`mailto:${user.email}`}>{user.email}</a>
                            <div className="user-card-actions">
                                <Link to={`/user/${user.id}`} className="user-button user-button-details">Details</Link>
                                <button
                                    onClick={() => handleEditUser(user.id)}
                                    type="button"
                                    className="user-button user-button-edit"
                                >
                                    Edit
                                </button>
                                <button
                                    onClick={() => handleDeleteUser(user.id)}
                                    type="button"
                                    className="user-button user-button-delete"
                                >
                                    Delete
                                </button>
                            </div>
                        </article>
                    ))}
                    {users.length === 0 && (
                        <p className="users-empty">No users yet. Add your first team member above.</p>
                    )}
                </div>
            </section>
        </div>
    );
};

export default Users;
