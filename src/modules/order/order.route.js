import { Router } from "express";
import { verifyToken, verifyUser } from "../../middlewares/auth.js";
import { postOrder, getMyOrders } from "./order.controller.js";
export default Router()
  .post("/", verifyToken, verifyUser, postOrder)
  .get("/my", verifyToken, verifyUser, getMyOrders);
