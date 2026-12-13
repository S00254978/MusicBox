import {describe, expect, it, vi} from "vitest";
import request from "supertest";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import app from "../src/app";
import UserModel from "../src/models/user.model";

describe("POST /api/users", () => {
    it("rejects a user with an invalid email", async () => {

        const response = await request(app)
        .post("/api/users")
        .send({
            username: "johnMusic",
            email:"not-an-email",
            
        });
        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid user data");

    });

describe("POST /api/auth/register", () => {
    it("validates and hashes a password without returning it", async () => {
        const create = vi.spyOn(UserModel, "create").mockResolvedValue({
            _id: "user-id", username: "johnMusic", email: "john@example.com",
        } as never);

        try {
            const invalid = await request(app).post("/api/auth/register").send({
                username: "johnMusic", email: "john@example.com", password: "short",
            });
            expect(invalid.status).toBe(400);
            expect(create).not.toHaveBeenCalled();

            const response = await request(app).post("/api/auth/register").send({
                username: "johnMusic", email: "john@example.com", password: "test-password",
            });
            expect(response.status).toBe(201);
            expect(response.body).toEqual({
                _id: "user-id", username: "johnMusic", email: "john@example.com",
            });
            const saved = create.mock.calls[0][0] as unknown as { passwordHash: string };
            expect(await argon2.verify(saved.passwordHash, "test-password")).toBe(true);
        } finally {
            create.mockRestore();
        }
    });
});

describe("POST /api/auth/login", () => {
    it("returns a signed token only for valid credentials", async () => {
        const secret = "test-secret-with-at-least-32-characters";
        const passwordHash = await argon2.hash("test-password");
        const select = vi.fn().mockResolvedValue({
            _id: "user-id", email: "john@example.com", passwordHash,
        });
        const findOne = vi.spyOn(UserModel, "findOne").mockReturnValue({ select } as never);
        vi.stubEnv("JWT_SECRET", secret);
        vi.stubEnv("JWT_EXPIRES_IN", "1h");

        try {
            const wrong = await request(app).post("/api/auth/login").send({
                email: "john@example.com", password: "wrong-password",
            });
            expect(wrong.status).toBe(401);

            const response = await request(app).post("/api/auth/login").send({
                email: "JOHN@example.com", password: "test-password",
            });
            expect(response.status).toBe(200);
            expect(jwt.verify(response.body.token, secret, { algorithms: ["HS256"] }))
                .toMatchObject({ sub: "user-id", email: "john@example.com" });
            expect(findOne).toHaveBeenLastCalledWith({ email: "john@example.com" });

            select.mockResolvedValue(null);
            const unknown = await request(app).post("/api/auth/login").send({
                email: "missing@example.com", password: "test-password",
            });
            expect(unknown.status).toBe(401);
            expect(unknown.body).toEqual(wrong.body);
        } finally {
            findOne.mockRestore();
            vi.unstubAllEnvs();
        }
    });
});

    it("rejects a username shorter than 3 characters", async () => {

            const response = await request(app)
            .post("/api/users")
            .send({
                username: "jo",
                email: "john@example.com",
            });
            expect(response.status).toBe(400);
            expect(response.body.message).toBe("Invalid user data");

        });

    });
