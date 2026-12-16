import {describe, expect,it, vi} from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../src/app";
import ReviewModel from "../src/models/review.model";


vi.mock("../src/models/review.model", () => ({
    default: {
        find: vi.fn(() => ({
            sort: vi.fn().mockResolvedValue([]),
        })),
        findByIdAndDelete: vi.fn(),
    },
}));

describe("POST /api/reviews", () => {

    it("rejects a rating outside the allowed range", async () => {

        const response = await request(app)
        .post("/api/reviews")
        .send({
            userId: "000000000000000000000000",
                spotifyAlbumId: "test-album-001",
                rating: 6,
                text: "Invalid rating",
                listenedAt: "2026-06-01T12:00:00Z",
        });
        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid review data");

    });

});

describe("GET /api/reviews/:reviewId", () => {
    it("returns 400 for a malformed reviewId", async () => {

        const response = await request(app)
        .get("/api/reviews/malformed-review-id");
        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid review ID");

    });

});

describe("GET /api/reviews", () => {
    it("returns an array of reviews", async () => {

        const response = await request(app)
            .get("/api/reviews");
        expect(response.status).toBe(200);
        expect(response.body).toEqual([]);

    });
});

describe("API explorer", () => {
    it("serves authentication endpoints and the bearer requirement", async () => {
        const specification = await request(app).get("/api/openapi.json");
        expect(specification.status).toBe(200);
        expect(specification.body.paths["/auth/register"].post).toBeDefined();
        expect(specification.body.paths["/auth/login"].post).toBeDefined();
        expect(specification.body.paths["/reviews/{reviewId}"].delete.security).toEqual([{ BearerAuth: [] }]);
        expect(specification.body.components.securitySchemes.BearerAuth.scheme).toBe("bearer");
        expect((await request(app).get("/api-docs/")).status).toBe(200);
    });
});

describe("DELETE /api/reviews/:reviewId", () => {
    it("only deletes reviews when a valid unexpired token is provided", async () => {
        const secret = "test-secret-with-at-least-32-characters";
        const path = "/api/reviews/000000000000000000000000";
        const remove = vi.mocked(ReviewModel.findByIdAndDelete);
        remove.mockResolvedValue({} as never);
        vi.stubEnv("JWT_SECRET", secret);

        try {
            const missing = await request(app).delete(path);
            expect(missing.status).toBe(401);

            const invalid = await request(app).delete(path).set("Authorization", "Bearer invalid");
            expect(invalid.status).toBe(401);

            const expired = jwt.sign({}, secret, { subject: "user-id", expiresIn: -1 });
            const expiredResponse = await request(app).delete(path).set("Authorization", `Bearer ${expired}`);
            expect(expiredResponse.status).toBe(401);

            const wrongAlgorithm = jwt.sign({}, secret, { subject: "user-id", expiresIn: "1h", algorithm: "HS384" });
            const wrongAlgorithmResponse = await request(app).delete(path).set("Authorization", `Bearer ${wrongAlgorithm}`);
            expect(wrongAlgorithmResponse.status).toBe(401);
            expect(remove).not.toHaveBeenCalled();

            const token = jwt.sign({}, secret, { subject: "user-id", expiresIn: "1h" });
            const success = await request(app).delete(path).set("Authorization", `Bearer ${token}`);
            expect(success.status).toBe(204);
            expect(remove).toHaveBeenCalledWith("000000000000000000000000");
        } finally {
            remove.mockReset();
            vi.unstubAllEnvs();
        }
    });
});
