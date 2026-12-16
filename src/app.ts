import express from "express";
import cors from "cors";
import reviewRoutes from "./routes/review.routes";
import { errorHandler } from "./middleware/errorHandler";
import userRoutes from "./routes/user.routes";
import authRoutes from "./routes/auth.routes";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import swaggerUi from "swagger-ui-express";
import { parse } from "yaml";

const app = express();
const openApi = parse(readFileSync(join(__dirname, "../openapi.yaml"), "utf8"));

app.use(cors());
app.use(express.json());

app.get("/",(req,res) => {
    res.send("Hello world!")
});
app.use("/api/reviews", reviewRoutes);
app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.get("/api/openapi.json", (_req, res) => res.json(openApi));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApi));
app.use(errorHandler);
export default app;