import { Router } from "express";
import { verifyToken, verifyUser } from "../../middlewares/auth.js";
import { checkout, confirm, cancel, getMyPayments, getSummary } from "./payment.controller.js";

const buyer = [verifyToken, verifyUser];
export default Router()
  .post("/checkout", buyer, checkout)
  .get("/confirm", buyer, confirm)
  .post("/cancel", buyer, cancel)
  .get("/my", buyer, getMyPayments)
  .get("/summary", buyer, getSummary);
