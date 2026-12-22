import { Router } from "express";
import { getBatches, getBatch, getPublicStats } from "./batch.controller.js";
import { create, update, remove, changeStatus, batchOrders, mine } from "./batch.manage.js";
import { verifyToken, verifyOperator } from "../../middlewares/auth.js";

const operator = [verifyToken, verifyOperator];
export default Router()
  .get("/", getBatches)
  .get("/mine", operator, mine)
  .get("/stats", getPublicStats)
  .get("/:id", getBatch)
  .post("/", operator, create)
  .patch("/:id", operator, update)
  .delete("/:id", operator, remove)
  .patch("/:id/status", operator, changeStatus)
  .get("/:id/orders", operator, batchOrders);
