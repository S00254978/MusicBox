import express from "express";
import cors from "cors";
import reviewRoutes from "./routes/review.routes";
import { errorHandler } from "./middleware/errorHandler";
import userRoutes from "./routes/user.routes";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/",(req,res) => {
    res.send("Hello world!")
});
app.use("/api/reviews", reviewRoutes);
app.use("/api/users", userRoutes);
app.use(errorHandler);
export default app;