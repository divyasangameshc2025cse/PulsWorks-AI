import { beforeAll, beforeEach, describe, expect, jest, test } from "@jest/globals";

process.env.JWT_SECRET = "pulseworks-test-secret";

let requireAuth;

beforeAll(async () => {
    ({ default: requireAuth } = await import("./auth.js"));
});

describe("Authentication requirement middleware", () => {
    let req;
    let res;
    let next;

    beforeEach(() => {
        req = { headers: {} };
        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };
        next = jest.fn();
    });

    test("returns 401 if no authorization header is present", () => {
        requireAuth(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Login Required" });
        expect(next).not.toHaveBeenCalled();
    });

    test("returns 401 if the authorization scheme is not Bearer", () => {
        req.headers.authorization = "Basic credentials";

        requireAuth(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Login Required" });
        expect(next).not.toHaveBeenCalled();
    });
});