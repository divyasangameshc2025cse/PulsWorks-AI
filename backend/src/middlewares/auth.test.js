import { describe } from "zod/v4/core";
import {expect, jest, test} from "@jest/globals";

describe("Testing Authingation requirement middleware", ()=>{
    let req;
    let res;
    let next;

    req = {
        Headers:{}
    }

    res = {
        status : jest.fn().mockReturnThis(),
        json:jest.fn()
    }
    next = jest.fn()
    test("should return 401 if no authorization header is present", ()=>{
        req={
            Authentication : "Bearer token here"
        }
        const requireAuth = require("../middlewares/auth.js").default;
        requireAuth(req,res,next);
        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message:"Login Required"});
    });


}
)