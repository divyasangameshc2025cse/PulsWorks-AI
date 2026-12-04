import rateLimit from "express-rate-limit";

const aiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    limit: 5,
    keyGenerator: (req) => {
        return req.user.userId;
    },
    handler: (req, res) => {
        res.status(429).json({ message: "Too many AI requests, please try again later." });
    },
});

export default aiLimiter;