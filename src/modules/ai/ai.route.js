import { Router } from "express";
import rateLimit from "express-rate-limit";
import { verifyToken, verifyUser, verifyOperator } from "../../middlewares/auth.js";
import { postChat, postDescribe } from "./ai.controller.js";

// 15 AI requests per minute for each signed-in person
const limiter = rateLimit({
  windowMs: 60_000, limit: 15, keyGenerator: (req) => req.user.email, validate: false,
  message: { message: "Too many AI requests. Please wait a minute." },
});

export default Router()
  .post("/chat", verifyToken, verifyUser, limiter, postChat)
  .post("/describe", verifyToken, verifyOperator, limiter, postDescribe);
