import { Router } from "express";
import { verifyToken, verifyAdmin } from "../../middlewares/auth.js";
import { getCrops, postCrop, patchCrop, deleteCrop } from "./crop.controller.js";

const admin = [verifyToken, verifyAdmin];
export default Router().get("/", getCrops).post("/", admin, postCrop).patch("/:id", admin, patchCrop).delete("/:id", admin, deleteCrop);
