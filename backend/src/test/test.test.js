import { afterAll, beforeAll, describe, expect, test } from "@jest/globals";
import express from "express";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "pulseworks-test-secret";

let requireAuth;
let server;

beforeAll(async () => {
    ({ default: requireAuth } = await import("../middlewares/auth.js"));

    const app = express();
    app.get("/protected", requireAuth, (req, res) => {
        res.json({ userId: req.user.userId });
    });

    await new Promise((resolve) => {
        server = app.listen(0, "127.0.0.1", resolve);
    });
});

afterAll(async () => {
    if (server) {
        await new Promise((resolve, reject) => {
            server.close((error) => error ? reject(error) : resolve());
        });
    }
});

const baseUrl = () => `http://127.0.0.1:${server.address().port}`;

describe("Authentication middleware", () => {
    test("rejects requests with no authorization header", async () => {
        const response = await fetch(`${baseUrl()}/protected`);

        expect(response.status).toBe(401);
        await expect(response.json()).resolves.toEqual({ message: "Login Required" });
    });

    test("rejects malformed bearer tokens", async () => {
        const response = await fetch(`${baseUrl()}/protected`, {
            headers: { authorization: "Basic credentials" }
        });

        expect(response.status).toBe(401);
        await expect(response.json()).resolves.toEqual({ message: "Login Required" });
    });

    test("allows a valid bearer token", async () => {
        const token = jwt.sign(
            { userId: "507f1f77bcf86cd799439011" },
            process.env.JWT_SECRET,
            { expiresIn: "1h" }
        );
        const response = await fetch(`${baseUrl()}/protected`, {
            headers: { authorization: `Bearer ${token}` }
        });

        expect(response.status).toBe(200);
        await expect(response.json()).resolves.toEqual({
            userId: "507f1f77bcf86cd799439011"
        });
    });

    test("rejects an invalid bearer token", async () => {
        const response = await fetch(`${baseUrl()}/protected`, {
            headers: { authorization: "Bearer not-a-valid-token" }
        });

        expect(response.status).toBe(401);
        await expect(response.json()).resolves.toEqual({
            message: "Invalid or expired token"
        });
    });
});