import { Router } from "express";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import UserModel from "../models/user.model";
import { createUserSchema } from "../schemas/user.schema";
import { z } from "zod";

const router = Router();
const registerSchema = createUserSchema.extend({
    password: z.string().min(6).max(64),
});
const loginSchema = z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(1).max(64),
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

router.post("/login", async (req, res, next) => {
    const result = loginSchema.safeParse(req.body);
    if (!result.success) {
        res.status(400).json({ message: "Invalid login data" });
        return;
    }

    try {
        const user = await UserModel.findOne({ email: result.data.email }).select("+passwordHash");
        if (!user?.passwordHash || !(await argon2.verify(user.passwordHash, result.data.password))) {
            res.status(401).json({ message: "Invalid email or password" });
            return;
        }

        const secret = z.string().min(32).parse(process.env.JWT_SECRET);
        const expiresIn = z.string().regex(/^[1-9]\d*[smhd]$/).default("1h")
            .parse(process.env.JWT_EXPIRES_IN) as jwt.SignOptions["expiresIn"];
        const token = jwt.sign({ email: user.email }, secret, {
            algorithm: "HS256",
            subject: user._id.toString(),
            expiresIn,
        });
        res.status(200).json({ token });
    } catch (error) {
        next(error);
    }
});

export default router;