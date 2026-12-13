import { Router } from "express";
import argon2 from "argon2";
import UserModel from "../models/user.model";
import { createUserSchema } from "../schemas/user.schema";
import { z } from "zod";

const router = Router();
const registerSchema = createUserSchema.extend({
    password: z.string().min(6).max(64),
});

router.post("/register", async (req, res, next) => {
    const result = registerSchema.safeParse(req.body);
    if (!result.success) {
        res.status(400).json({ message: "Invalid user data", errors: result.error.issues });
        return;
    }

    try {
        const { username, email, password } = result.data;
        const passwordHash = await argon2.hash(password, {
            type: argon2.argon2id,
            memoryCost: 19456,
            timeCost: 2,
            parallelism: 1,
        });
        const user = await UserModel.create({ username, email, passwordHash });
        res.status(201).json({ _id: user._id, username: user.username, email: user.email });
    } catch (error) {
        next(error);
    }
});

export default router;