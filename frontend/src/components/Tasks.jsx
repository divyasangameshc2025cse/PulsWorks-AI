import { useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Link, useOutletContext } from "react-router";
import api from "../api.js";

const taskSchema = z.object({
    title: z.string().trim().min(3, "Title must be 3-120 characters").max(120, "Title must be 3-120 characters"),
    description: z.string(),
    status: z.enum(["To Do", "In Progress", "Done"]),
    priority: z.enum(["Low", "Medium", "High"]),
    dueDate: z.string(),
    owner: z.string().min(1, "Owner is required"),
});

const filters = ["All", "To Do", "In Progress", "Done"];
const priorities = ["Low", "Medium", "High"];
const taskId = (task) => task._id ?? task.id;
const defaultOwner = sessionStorage.getItem("currentUserEmail") || "Unassigned";

const normalizeStatus = (status) => {
    const normalized = status?.toLowerCase();
    if (normalized === "todo" || normalized === "to do") return "To Do";
    if (normalized === "doing" || normalized === "in progress") return "In Progress";
    if (normalized === "done" || normalized === "completed") return "Done";
    return status || "To Do";
};

const requestErrorMessage = (error) => {
    if (error.response?.data?.message) return error.response.data.message;
    if (error.code === "ERR_NETWORK") {
        return "Cannot connect to the task service. Start the backend with `npm run dev` in the backend folder, then try again.";
    }
    return error.message;
};

const statusClass = (status) => {
    const normalized = normalizeStatus(status);
    if (normalized === "Done") return "task-status done";
    if (normalized === "In Progress") return "task-status progress";
    return "task-status todo";
};

const Tasks = () => {
    const { isActivityOpen } = useOutletContext();
    const [tasks, setTasks] = useState([]);
    const [workspaces, setWorkspaces] = useState([]);
    const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");
    const [workspaceMembers, setWorkspaceMembers] = useState([]);
    const [workspaceName, setWorkspaceName] = useState("");
    const [inviteEmail, setInviteEmail] = useState("");
    const [workspaceMessage, setWorkspaceMessage] = useState("");
    const [workspaceError, setWorkspaceError] = useState("");
    const [isCreatingWorkspace, setIsCreatingWorkspace] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [activeFilter, setActiveFilter] = useState("All");
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [uploadingTaskId, setUploadingTaskId] = useState(null);
    const [deletingImageId, setDeletingImageId] = useState(null);
    const [summarizingTaskId, setSummarizingTaskId] = useState(null);
    const [summaries, setSummaries] = useState({});
    const [chatMessages, setChatMessages] = useState([
        { role: "assistant", content: "Hi! Ask me anything about your tasks." },
    ]);
    const [chatInput, setChatInput] = useState("");
    const [isChatSending, setIsChatSending] = useState(false);
    const [chatError, setChatError] = useState("");
    const chatEndRef = useRef(null);
    const [error, setError] = useState("");
    const {
        register,
        handleSubmit,
        reset,
        formState: { errors },
    } = useForm({
        defaultValues: { title: "", description: "", status: "To Do", priority: "Medium", dueDate: "", owner: defaultOwner },
        resolver: zodResolver(taskSchema),
    });

    useEffect(() => {
        api.get("/workspace")
            .then((response) => setWorkspaces(Array.isArray(response.data) ? response.data : []))
            .catch((requestError) => setWorkspaceError(requestErrorMessage(requestError)));
    }, []);

    useEffect(() => {
        let isCurrent = true;
        const params = selectedWorkspaceId ? { workspaceId: selectedWorkspaceId } : {};
        api.get("/tasks", { params })
            .then((response) => {
                if (isCurrent) setTasks(Array.isArray(response.data) ? response.data : []);
            })
            .catch((requestError) => {
                if (isCurrent) setError(requestErrorMessage(requestError));
            });

        if (selectedWorkspaceId) {
            api.get(`/workspace/${selectedWorkspaceId}/members`)
                .then((response) => {
                    if (isCurrent) setWorkspaceMembers(Array.isArray(response.data) ? response.data : []);
                })
                .catch((requestError) => {
                    if (isCurrent) setWorkspaceError(requestErrorMessage(requestError));
                });
        }

        return () => {
            isCurrent = false;
        };
    }, [selectedWorkspaceId]);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [chatMessages, isChatSending]);

    const visibleTasks = useMemo(
        () => activeFilter === "All"
            ? tasks
            : tasks.filter((task) => normalizeStatus(task.status) === activeFilter),
        [activeFilter, tasks],
    );

    const closeForm = () => {
        setEditingTask(null);
        setIsFormOpen(false);
        reset({ title: "", description: "", status: "To Do", priority: "Medium", dueDate: "", owner: defaultOwner });
    };

    const handleAddTask = async (values) => {
        setError("");
        const taskValues = {
            ...values,
            dueDate: values.dueDate || null,
            owner: editingTask?.owner || defaultOwner,
            ...(!editingTask && selectedWorkspaceId ? { workspaceId: selectedWorkspaceId } : {}),
        };
        try {
            if (editingTask) {
                const response = await api.put(`/tasks/${taskId(editingTask)}`, taskValues);
                const updatedTask = response.data.updatedTask;
                setTasks((currentTasks) => currentTasks.map((task) =>
                    taskId(task) === taskId(editingTask) ? updatedTask : task
                ));
            } else {
                const response = await api.post("/tasks", taskValues);
                const createdTask = response.data.task ?? response.data;
                setTasks((currentTasks) => [...currentTasks, createdTask]);
            }
            closeForm();
        } catch (requestError) {
            setError(requestErrorMessage(requestError));
        }
    };

    const handleCreateWorkspace = async (event) => {
        event.preventDefault();
        const name = workspaceName.trim();
        if (!name) return;

        setWorkspaceError("");
        setWorkspaceMessage("");
        try {
            const response = await api.post("/workspace/add", { name });
            const createdWorkspace = { ...response.data.result, role: "Admin" };
            setWorkspaces((current) => [...current, createdWorkspace]);
            setSelectedWorkspaceId(String(createdWorkspace._id));
            setWorkspaceName("");
            setIsCreatingWorkspace(false);
            setWorkspaceMessage("Workspace created.");
        } catch (requestError) {
            setWorkspaceError(requestErrorMessage(requestError));
        }
    };

    const handleInviteMember = async (event) => {
        event.preventDefault();
        if (!selectedWorkspaceId || !inviteEmail.trim()) return;

        setWorkspaceError("");
        setWorkspaceMessage("");
        try {
            await api.post(`/workspace/addUser/${selectedWorkspaceId}`, { email: inviteEmail.trim() });
            const response = await api.get(`/workspace/${selectedWorkspaceId}/members`);
            setWorkspaceMembers(response.data);
            setInviteEmail("");
            setWorkspaceMessage("Member added to workspace.");
        } catch (requestError) {
            setWorkspaceError(requestErrorMessage(requestError));
        }
    };

    const handleEditTask = (task) => {
        setEditingTask(task);
        setIsFormOpen(true);
        reset({
            title: task.title ?? "",
            description: task.description ?? "",
            status: normalizeStatus(task.status),
            priority: task.priority ?? "Medium",
            dueDate: task.dueDate ? new Date(task.dueDate).toISOString().slice(0, 10) : "",
            owner: task.owner ?? "",
        });
    };

    const handleDeleteTask = async (id) => {
        setError("");
        try {
            await api.delete(`/tasks/${id}`);
            setTasks((currentTasks) => currentTasks.filter((task) => taskId(task) !== id));
        } catch (requestError) {
            setError(requestErrorMessage(requestError));
        }
    };

    const handleImageUpload = async (event, task) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setError("");
        setUploadingTaskId(taskId(task));
        const formData = new FormData();
        formData.append("image", file);

        try {
            const response = await api.post(`/tasks/${taskId(task)}/images`, formData);
            setTasks((currentTasks) => currentTasks.map((currentTask) =>
                taskId(currentTask) === taskId(task) ? response.data : currentTask
            ));
        } catch (requestError) {
            setError(requestErrorMessage(requestError));
        } finally {
            setUploadingTaskId(null);
            event.target.value = "";
        }
    };

    const handleDeleteImage = async (task, image) => {
        if (!image._id) {
            setError("This image cannot be deleted because it has no image ID.");
            return;
        }

        setError("");
        setDeletingImageId(String(image._id));
        try {
            const response = await api.delete(`/tasks/${taskId(task)}/images/${image._id}`);
            setTasks((currentTasks) => currentTasks.map((currentTask) =>
                taskId(currentTask) === taskId(task) ? response.data : currentTask
            ));
        } catch (requestError) {
            setError(requestErrorMessage(requestError));
        } finally {
            setDeletingImageId(null);
        }
    };

    const handleSummarizeTask = async (task) => {
        setError("");
        setSummarizingTaskId(taskId(task));
        try {
            const response = await api.post(`/ai/summarize/${taskId(task)}`);
            setSummaries((currentSummaries) => ({
                ...currentSummaries,
                [taskId(task)]: response.data.summary,
            }));
        } catch (requestError) {
            setError(requestErrorMessage(requestError));
        } finally {
            setSummarizingTaskId(null);
        }
    };

    const handleChatSubmit = async (event) => {
        event.preventDefault();
        const message = chatInput.trim();
        if (!message || isChatSending) return;

        const conversation = [
            ...chatMessages.slice(-10),
            { role: "user", content: message },
        ].map(({ role, content }) => `${role === "user" ? "User" : "Assistant"}: ${content}`).join("\n");

        setChatInput("");
        setChatError("");
        setChatMessages((currentMessages) => [...currentMessages, { role: "user", content: message }]);
        setIsChatSending(true);

        try {
            const response = await api.post("/ai/analyse", {
                content: `You are a helpful, concise task management assistant. Continue this conversation:\n${conversation}\nAssistant:`,
            });
            const reply = response.data.result;
            if (typeof reply !== "string" || !reply.trim()) {
                throw new Error("The AI returned an empty response. Please try again.");
            }
            setChatMessages((currentMessages) => [
                ...currentMessages,
                { role: "assistant", content: reply.trim() },
            ]);
        } catch (requestError) {
            setChatError(requestErrorMessage(requestError));
        } finally {
            setIsChatSending(false);
        }
    };

    return (
        <div className="tasks-layout">
            <section className="tasks-board" aria-labelledby="tasks-heading">
                <div className="tasks-heading-row">
                    <h1 id="tasks-heading">Tasks</h1>
                    <button
                        type="button"
                        className="primary-button"
                        onClick={() => {
                            setEditingTask(null);
                            reset({ title: "", description: "", status: "To Do", priority: "Medium", dueDate: "", owner: defaultOwner });
                            setError("");
                            setIsFormOpen(true);
                        }}
                    >
                        + New Task
                    </button>
                </div>

                <section className="workspace-controls" aria-label="Workspace management">
                    <label>
                        Current workspace
                        <select
                            value={selectedWorkspaceId}
                            onChange={(event) => {
                                setSelectedWorkspaceId(event.target.value);
                                setTasks([]);
                                setWorkspaceMembers([]);
                                setWorkspaceError("");
                                setWorkspaceMessage("");
                            }}
                        >
                            <option value="">Personal tasks</option>
                            {workspaces.map((workspace) => (
                                <option key={workspace._id} value={workspace._id}>{workspace.name}</option>
                            ))}
                        </select>
                    </label>
                    <button className="modal-cancel" type="button" onClick={() => setIsCreatingWorkspace((open) => !open)}>
                        {isCreatingWorkspace ? "Cancel" : "Create workspace"}
                    </button>
                    {selectedWorkspaceId && workspaces.find((workspace) => String(workspace._id) === selectedWorkspaceId)?.role === "Admin" && (
                        <form className="workspace-invite-form" onSubmit={handleInviteMember}>
                            <label htmlFor="workspace-invite-email">Invite by account email</label>
                            <input
                                id="workspace-invite-email"
                                type="email"
                                value={inviteEmail}
                                onChange={(event) => setInviteEmail(event.target.value)}
                                placeholder="name@example.com"
                                required
                            />
                            <button className="modal-cancel" type="submit">Add member</button>
                        </form>
                    )}
                </section>
                {isCreatingWorkspace && (
                    <form className="workspace-create-form" onSubmit={handleCreateWorkspace}>
                        <label htmlFor="workspace-name">Workspace name</label>
                        <input
                            id="workspace-name"
                            value={workspaceName}
                            onChange={(event) => setWorkspaceName(event.target.value)}
                            maxLength={100}
                            placeholder="e.g. Product team"
                            required
                        />
                        <button className="primary-button" type="submit">Create</button>
                    </form>
                )}
                {workspaceError && <p className="request-error" role="alert">{workspaceError}</p>}
                {workspaceMessage && <p className="workspace-message" role="status">{workspaceMessage}</p>}
                {selectedWorkspaceId && workspaceMembers.length > 0 && (
                    <p className="workspace-members">
                        Members: {workspaceMembers.map((member) => member.name).join(", ")}
                    </p>
                )}

                {isFormOpen && (
                    <div className="task-modal-backdrop" onMouseDown={(event) => {
                        if (event.target === event.currentTarget) closeForm();
                    }}>
                        <section className="task-modal" role="dialog" aria-modal="true" aria-labelledby="task-modal-title">
                            <h2 id="task-modal-title">{editingTask ? "Edit Task" : "New Task"}</h2>
                            <form onSubmit={handleSubmit(handleAddTask)}>
                                <label className="modal-field">
                                    Title
                                    <input {...register("title")} maxLength={120} placeholder="Enter task title" autoFocus />
                                    {errors.title && <span className="field-error" role="alert">{errors.title.message}</span>}
                                </label>
                                <label className="modal-field">
                                    Description
                                    <textarea {...register("description")} rows={3} />
                                </label>
                                <div className="modal-select-row">
                                    <label className="modal-field">
                                        Status
                                        <select {...register("status")}>
                                            {filters.slice(1).map((filter) => <option key={filter}>{filter}</option>)}
                                        </select>
                                    </label>
                                    <label className="modal-field">
                                        Priority
                                        <select {...register("priority")}>
                                            {priorities.map((priority) => <option key={priority}>{priority}</option>)}
                                        </select>
                                    </label>
                                    <label className="modal-field">
                                        Due date
                                        <input {...register("dueDate")} type="date" />
                                    </label>
                                </div>
                                {error && <p className="request-error" role="alert">{error}</p>}
                                <div className="task-modal-actions">
                                    <button className="modal-cancel" type="button" onClick={closeForm}>Cancel</button>
                                    <button className="primary-button" type="submit">
                                        Save task
                                    </button>
                                </div>
                            </form>
                        </section>
                    </div>
                )}

                <div className="task-filters" role="group" aria-label="Filter tasks">
                    {filters.map((filter) => (
                        <button
                            key={filter}
                            type="button"
                            className={`filter-button${activeFilter === filter ? " selected" : ""}`}
                            aria-pressed={activeFilter === filter}
                            onClick={() => setActiveFilter(filter)}
                        >
                            {filter === "In Progress" ? "Doing" : filter}
                        </button>
                    ))}
                </div>

                {error && !isFormOpen && <p className="request-error" role="alert">{error}</p>}

                <div className="task-grid">
                    {visibleTasks.map((task) => (
                        <article className="task-card" key={taskId(task)}>
                            <Link className="task-card-title" to={`/task/${taskId(task)}`}>{task.title}</Link>
                            {task.description && <p className="task-description">{task.description}</p>}
                            {summaries[taskId(task)] && (
                                <p className="task-summary" aria-live="polite">
                                    <strong>AI summary:</strong> {summaries[taskId(task)]}
                                </p>
                            )}
                            {task.images?.length > 0 && (
                                <div className="task-card-images" aria-label="Task images">
                                    {task.images.map((image) => (
                                        <div className="task-card-image" key={image._id ?? image.publicId}>
                                            <a
                                                className="task-card-image-link"
                                                href={image.url}
                                                target="_blank"
                                                rel="noreferrer"
                                                aria-label={`View ${image.originalName}`}
                                            >
                                                <img src={image.url} alt={image.originalName} />
                                            </a>
                                            <button
                                                className="task-image-delete"
                                                type="button"
                                                aria-label={`Delete ${image.originalName}`}
                                                title={`Delete ${image.originalName}`}
                                                disabled={deletingImageId === String(image._id)}
                                                onClick={() => handleDeleteImage(task, image)}
                                            >
                                                <span aria-hidden="true">&times;</span>
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                            <div className="task-card-meta">
                                <span className={statusClass(task.status)}>{normalizeStatus(task.status)}</span>
                                {task.priority && <span className={`task-priority ${task.priority.toLowerCase()}`}>{task.priority}</span>}
                            </div>
                            <p className="task-owner">
                                {task.dueDate
                                    ? `Due ${new Date(task.dueDate).toLocaleDateString()}`
                                    : `Owner · ${task.owner}`}
                            </p>
                            <button
                                className="task-action-summarize"
                                type="button"
                                disabled={summarizingTaskId !== null}
                                aria-busy={summarizingTaskId === taskId(task)}
                                onClick={() => handleSummarizeTask(task)}
                            >
                                {summarizingTaskId === taskId(task) ? "Summarizing..." : "Summerize"}
                            </button>
                            <div className="task-actions">
                                <label className="task-action-upload">
                                    {uploadingTaskId === taskId(task) ? "Uploading..." : "Add file"}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        aria-label={`Add image to ${task.title}`}
                                        disabled={uploadingTaskId === taskId(task)}
                                        onChange={(event) => handleImageUpload(event, task)}
                                    />
                                </label>
                                <button className="task-action-edit" type="button" onClick={() => handleEditTask(task)}>Edit</button>
                                <button className="task-action-delete" type="button" onClick={() => handleDeleteTask(taskId(task))}>Delete</button>
                            </div>
                        </article>
                    ))}
                    {visibleTasks.length === 0 && (
                        <p className="empty-tasks">{tasks.length === 0 ? "No tasks yet. Create your first task." : "No tasks in this filter."}</p>
                    )}
                </div>
            </section>

            <aside
                id="activity-panel"
                className={`activity-panel${isActivityOpen ? " open" : ""}`}
                aria-labelledby="activity-heading"
                aria-hidden={!isActivityOpen}
            >
                <div className="activity-heading-row">
                    <h2 id="activity-heading">Activity feed</h2>
                </div>
                <div className="activity-list">
                    {tasks.slice(0, 5).map((task) => (
                        <div className="activity-item" key={taskId(task)}>
                            <span className="activity-dot" />
                            <div className="activity-copy">
                                <strong>{task.title}</strong>
                                <span>{task.owner} · {task.status || "To Do"}</span>
                            </div>
                        </div>
                    ))}
                    {tasks.length === 0 && <p className="activity-empty">Task updates will show up here.</p>}
                </div>
            </aside>
            {/* <section className="ai-chat-widget" aria-label="AI chat assistant">
                <header className="ai-chat-header">
                    <h2>AI Assistant</h2>
                    <span>Task chat</span>
                </header>
                <div className="ai-chat-messages" role="log" aria-live="polite" aria-relevant="additions">
                    {chatMessages.map((message, index) => (
                        <div
                            className={`ai-chat-message ${message.role}`}
                            key={`${message.role}-${index}`}
                        >
                            <span className="ai-chat-message-label">
                                {message.role === "user" ? "You" : "AI"}
                            </span>
                            <p>{message.content}</p>
                        </div>
                    ))}
                    {isChatSending && <p className="ai-chat-pending">AI is thinking...</p>}
                    <div ref={chatEndRef} />
                </div>
                {chatError && <p className="ai-chat-error" role="alert">{chatError}</p>}
                <form className="ai-chat-form" onSubmit={handleChatSubmit}>
                    <input
                        type="text"
                        aria-label="Message AI assistant"
                        placeholder="Ask about your tasks..."
                        value={chatInput}
                        onChange={(event) => setChatInput(event.target.value)}
                        disabled={isChatSending}
                    />
                    <button type="submit" disabled={isChatSending || !chatInput.trim()}>
                        {isChatSending ? "..." : "Send"}
                    </button>
                </form>
            </section> */}
        </div>
    );
};

export default Tasks;
