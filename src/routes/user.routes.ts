import { Router } from "express";
import UserModel from "../models/user.model";
import { validateCreateUser } from "../middleware/validate";

const router = Router();

router.get("/", async (_req, res, next) => {
    try {
        res.status(200).json(await UserModel.find().sort({ username: 1 }));
    } catch (error) {
        next(error);
    }
});

router.post("/",validateCreateUser, async (req,res,next) => {

    try{
        const user = await UserModel.create(req.body)
        res.status(201).json(user);
    } 
    
    catch (error) {
        next(error);
    }

});

export default router;