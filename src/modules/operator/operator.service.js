import Batch from "../batch/batch.model.js";
import Order from "../order/order.model.js";
import Payment from "../payment/payment.model.js";

// Revenue is valid payments minus the orders waiting for a refund
export async function operatorStats(operatorEmail) {
  const [batches] = await Batch.aggregate([
    { $match: { operatorEmail } },
    { $group: {
      _id: null, totalBatches: { $sum: 1 },
      openBatches: { $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] } },
      kgSold: { $sum: { $subtract: ["$totalKg", "$availableKg"] } },
    } },
  ]);
  const [paid] = await Payment.aggregate([{ $match: { operatorEmail, status: "VALID" } }, { $group: { _id: null, sum: { $sum: "$amount" } } }]);
  const [refunds] = await Order.aggregate([{ $match: { operatorEmail, paymentStatus: "refund_pending" } }, { $group: { _id: null, sum: { $sum: "$totalAmount" } } }]);
  return {
    totalBatches: batches?.totalBatches || 0, openBatches: batches?.openBatches || 0, kgSold: batches?.kgSold || 0,
    revenue: (paid?.sum || 0) - (refunds?.sum || 0),
  };
}

import { fillMonths, monthStart, monthGroup } from "../../utils/months.js";

export async function operatorCharts(operatorEmail) {
  const match = { $match: { operatorEmail, status: "VALID", createdAt: { $gte: monthStart() } } };
  const [monthly, byCrop, batches] = await Promise.all([
    Payment.aggregate([match, { $group: { _id: monthGroup, amount: { $sum: "$amount" } } }]),
    Payment.aggregate([{ $match: { operatorEmail, status: "VALID" } }, { $group: { _id: "$cropName", amount: { $sum: "$amount" } } }, { $sort: { amount: -1 } }]),
    Batch.find({ operatorEmail }).sort({ createdAt: -1 }),
  ]);
  const withSold = batches.map((b) => ({ id: b._id, title: b.title, status: b.status, sold: b.totalKg - b.availableKg, totalKg: b.totalKg }));
  return {
    monthly: fillMonths(monthly),
    byCrop: byCrop.map((c) => ({ name: c._id, amount: c.amount })),
    topBatches: [...withSold].sort((a, b) => b.sold - a.sold).slice(0, 5),
    openList: withSold.filter((b) => b.status === "open").slice(0, 5),
  };
}
