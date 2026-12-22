import { Router } from "express";
import { verifyToken, verifyOperator } from "../../middlewares/auth.js";
import { getStats } from "./operator.controller.js";
export default Router().get("/stats", verifyToken, verifyOperator, getStats);
