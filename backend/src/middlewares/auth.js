import jwt from 'jsonwebtoken';

export const JWT_SECRET = process.env.JWT_SECRET;

const requireAuth = (req, res, next) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
        return res.status(401).json({message:"Login Required"});
    }

    const token = header.slice("Bearer ".length).trim();
    if (!token) {
        return res.status(401).json({message:"Login Required"});
    }

    try{
        req.user=jwt.verify(token, JWT_SECRET);
        next();
    } catch(err){
        res.status(401).json({message:"Invalid or expired token"});
    }

};

export default requireAuth;