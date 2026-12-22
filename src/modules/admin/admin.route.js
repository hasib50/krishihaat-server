import { Router } from "express";
import { verifyToken, verifyAdmin } from "../../middlewares/auth.js";
import { getStats, getUsers, verifyOperator, getBatches, getPayments } from "./admin.controller.js";

export default Router()
  .get("/stats", verifyToken, verifyAdmin, getStats)
  .get("/users", verifyToken, verifyAdmin, getUsers)
  .patch("/users/:id/verify", verifyToken, verifyAdmin, verifyOperator)
  .get("/batches", verifyToken, verifyAdmin, getBatches)
  .get("/payments", verifyToken, verifyAdmin, getPayments);
