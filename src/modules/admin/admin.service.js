import mongoose from "mongoose";
import Batch from "../batch/batch.model.js";
import Payment from "../payment/payment.model.js";
import { check } from "../../utils/check.js";

const users = () => mongoose.connection.collection("user");
const valid = { $match: { status: "VALID" } };
const withBatch = { $lookup: { from: "batches", localField: "batchId", foreignField: "_id", as: "batch" } };

export async function adminStats() {
  const [roles, totalBatches, revenue, byCategory, topGroups] = await Promise.all([
    users().aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]).toArray(),
    Batch.countDocuments(),
    Payment.aggregate([valid, { $group: { _id: null, sum: { $sum: "$amount" } } }]),
    Payment.aggregate([valid, withBatch, { $unwind: "$batch" }, { $group: { _id: "$batch.category", revenue: { $sum: "$amount" } } }, { $sort: { revenue: -1 } }]),
    Payment.aggregate([valid, withBatch, { $unwind: "$batch" }, { $group: { _id: "$batch.farmName", revenue: { $sum: "$amount" } } }, { $sort: { revenue: -1 } }, { $limit: 3 }]),
  ]);
  const count = (role) => roles.find((r) => r._id === role)?.count || 0;
  return {
    totalUsers: count("user"), totalOperators: count("operator"), totalBatches, revenue: revenue[0]?.sum || 0,
    waitingOperators: await users().countDocuments({ role: "operator", isVerified: { $ne: true } }),
    byCategory: byCategory.map((c) => ({ category: c._id, revenue: c.revenue })),
    topGroups: topGroups.map((g) => ({ farmName: g._id, revenue: g.revenue })),
  };
}

export const allUsers = () => users().find().sort({ createdAt: -1 }).toArray();

export async function setVerified(id, isVerified) {
  check(mongoose.isValidObjectId(id), "Invalid id");
  const result = await users().updateOne({ _id: new mongoose.Types.ObjectId(id), role: "operator" }, { $set: { isVerified: Boolean(isVerified) } });
  check(result.matchedCount, "Operator not found", 404);
}

export const allBatches = () => Batch.find().sort({ createdAt: -1 });
export const allPayments = () => Payment.find().sort({ createdAt: -1 });

import Order from "../order/order.model.js";
import { fillMonths, monthStart, monthGroup } from "../../utils/months.js";

const countBy = (rows) => rows.map((r) => ({ status: r._id, count: r.count }));

export async function adminCharts() {
  const [monthly, orders, batches, recent] = await Promise.all([
    Payment.aggregate([{ $match: { status: "VALID", createdAt: { $gte: monthStart() } } }, { $group: { _id: monthGroup, amount: { $sum: "$amount" } } }]),
    Order.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Batch.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
    Payment.find().sort({ createdAt: -1 }).limit(5),
  ]);
  return { recent, monthly: fillMonths(monthly), ordersByStatus: countBy(orders), batchesByStatus: countBy(batches) };
}
