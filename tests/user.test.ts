import {describe, expect, it, vi} from "vitest";
import request from "supertest";
import argon2 from "argon2";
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
