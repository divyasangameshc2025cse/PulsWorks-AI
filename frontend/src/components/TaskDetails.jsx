import { useEffect, useState } from "react";
import { useParams } from "react-router";
import api from "../api.js";

const TaskDetails = () => {
    const { id } = useParams();
    const [data, setData] = useState({});
    const [deletingImageId, setDeletingImageId] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        api.get(`/tasks/${id}`).then((response) => setData(response.data));
    }, [id]);

    const handleDeleteImage = async (image) => {
        if (!image._id) {
            setError("This image cannot be deleted because it has no image ID.");
            return;
        }

        setError("");
        setDeletingImageId(String(image._id));
        try {
            const response = await api.delete(`/tasks/${id}/images/${image._id}`);
            setData(response.data);
        } catch (requestError) {
            setError(requestError.response?.data?.message ?? requestError.message);
        } finally {
            setDeletingImageId(null);
        }
    };

    return (
        <>
            <div><b>TaskDetails :</b></div>
            {error && <p className="request-error" role="alert">{error}</p>}
            <div className="flex justify-center">
                <div>
                    <p><b>Title: </b>{data.title}</p>
                    <p><b>Description: </b>{data.description}</p>
                    <p><b>Status: </b>{data.status}</p>
                    <p><b>Priority: </b>{data.priority}</p>
                    <p><b>Due date: </b>{data.dueDate ? new Date(data.dueDate).toLocaleDateString() : "Not set"}</p>
                    <p><b>Owner: </b>{data.owner}</p>
                    {data.images?.length > 0 && (
                        <div className="task-card-images" aria-label="Task images">
                            {data.images.map((image) => (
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
                                        onClick={() => handleDeleteImage(image)}
                                    >
                                        <span aria-hidden="true">&times;</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default TaskDetails;
