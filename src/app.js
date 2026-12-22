import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import { connectDB } from "./config/db.js";
import cropRoutes from "./modules/crop/crop.route.js";
import batchRoutes from "./modules/batch/batch.route.js";
import orderRoutes from "./modules/order/order.route.js";
import paymentRoutes from "./modules/payment/payment.route.js";
import operatorRoutes from "./modules/operator/operator.route.js";
import adminRoutes from "./modules/admin/admin.route.js";
import aiRoutes from "./modules/ai/ai.route.js";

const app = express();
app.use(helmet(), cors({ origin: process.env.CLIENT_URL?.replace(/\/$/, "") }), express.json());
app.get("/", (req, res) => res.send("KrishiHaat API is running"));
// Vercel has no startup step, so connect on the first request and reuse it
let db;
app.use("/api", async (req, res, next) => {
  try {
    db ??= connectDB();
    await db;
    next();
  } catch (err) {
    db = null;
    next(err);
  }
});
// Express 4 does not catch async errors by itself
const safe = (router) => {
  router.stack.forEach((layer) => layer.route.stack.forEach((s) => {
    const fn = s.handle;
    s.handle = (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  }));
  return router;
};
app.use("/api/crops", safe(cropRoutes));
app.use("/api/batches", safe(batchRoutes));
app.use("/api/orders", safe(orderRoutes));
app.use("/api/payment", safe(paymentRoutes));
app.use("/api/operator", safe(operatorRoutes));
app.use("/api/admin", safe(adminRoutes));
app.use("/api/ai", safe(aiRoutes));
app.use((err, req, res, next) => {
  const status = err.status || (["ValidationError", "CastError"].includes(err.name) ? 400 : 500);
  res.status(status).json({ message: status === 500 ? "Something went wrong" : err.message });
});
export default app;
