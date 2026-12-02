import { useEffect, useState } from "react";
import { useParams } from "react-router";
import api from "../api/client.js";

const TaskDetails = () => {
    const { id } = useParams();
    const [data, setData] = useState({});

    useEffect(() => {
        api.get(`/tasks/${id}`).then((response) => setData(response.data));
    }, [id]);

    return (
        <>
            <div><b>TaskDetails :</b></div>
            <div className="flex justify-center">
                <div>
                    <p><b>Title: </b>{data.title}</p>
                    <p><b>Description: </b>{data.description}</p>
                    <p><b>Status: </b>{data.status}</p>
                    <p><b>Priority: </b>{data.priority}</p>
                    <p><b>Due date: </b>{data.dueDate ? new Date(data.dueDate).toLocaleDateString() : "Not set"}</p>
                    <p><b>Owner: </b>{data.owner}</p>
                </div>
            </div>
        </>
    );
};

export default TaskDetails;
