import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

export const authenticate: RequestHandler = (req, res, next) => {
    const match = /^Bearer\s+(\S+)$/i.exec(req.get("Authorization") ?? "");
    if (!match) {
        res.status(401).json({ message: "Authentication required" });
        return;
    }

    const secret = process.env.JWT_SECRET;
    if (!secret || secret.length < 32) {
        next(new Error("JWT_SECRET must be at least 32 characters"));
        return;
    }

    try {
        const payload = jwt.verify(match[1], secret, { algorithms: ["HS256"] });
        if (typeof payload !== "object" || typeof payload.sub !== "string" || typeof payload.exp !== "number") {
            res.status(401).json({ message: "Invalid or expired token" });
            return;
        }
    } catch {
        res.status(401).json({ message: "Invalid or expired token" });
        return;
    }

    next();
};