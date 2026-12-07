import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../middlewares/auth.js';

const socketAuth = (socket, next) => {
    const token = socket.handshake.auth?.token;
    if (typeof token !== 'string' || !token.trim()) {
        return next(new Error('Login Required'));
    }

    try {
        socket.user = jwt.verify(token, JWT_SECRET);
        next();
    } catch {
        next(new Error('Invalid or expired token'));
    }
};

export default socketAuth;