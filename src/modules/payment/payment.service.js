import Stripe from "stripe";
import { isValidObjectId } from "mongoose";
import Order from "../order/order.model.js";
import Payment from "./payment.model.js";
import { confirmPaidOrder } from "../order/order.service.js";
import { check } from "../../utils/check.js";

const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY);
const rate = () => Number(process.env.BDT_PER_UNIT) || 1;
const toMinorUnits = (bdt) => Math.round((bdt / rate()) * 100);

async function ownPendingOrder(orderId, email) {
  const order = isValidObjectId(orderId) && (await Order.findOne({ _id: orderId, buyerEmail: email }));
  check(order, "Order not found", 404);
  return order;
}

const record = (order, status, extra = {}) => ({
  orderId: order._id, batchId: order.batchId, tranId: order.tranId, amount: order.totalAmount, currency: "BDT",
  status, buyerEmail: order.buyerEmail, operatorEmail: order.operatorEmail, cropName: order.cropName, ...extra,
});

export async function startCheckout(orderId, email) {
  const order = await ownPendingOrder(orderId, email);
  check(order.status === "pending" && order.paymentStatus === "unpaid", "This order cannot be paid");
  const session = await stripe().checkout.sessions.create({
    mode: "payment",
    customer_email: order.buyerEmail,
    client_reference_id: String(order._id),
    line_items: [{
      quantity: 1,
      price_data: {
        currency: (process.env.STRIPE_CURRENCY || "bdt").toLowerCase(),
        unit_amount: toMinorUnits(order.totalAmount), // always recalculated from the saved order
        product_data: { name: `${order.batchTitle} (${order.quantityKg} kg)` },
      },
    }],
    success_url: `${process.env.CLIENT_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.CLIENT_URL}/payment/cancel?order=${order._id}`,
  });
  return { url: session.url };
}

// The browser only brings back a session id. Stripe is asked whether it was really paid.
export async function confirmPayment(sessionId, email) {
  check(typeof sessionId === "string" && sessionId.startsWith("cs_"), "Invalid session");
  const session = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["payment_intent.payment_method"] });
  const order = await ownPendingOrder(session.client_reference_id, email);
  const paid = session.payment_status === "paid" && session.amount_total === toMinorUnits(order.totalAmount);
  if (!paid) {
    if (order.status === "pending") {
      await Order.updateOne({ _id: order._id, status: "pending" }, { status: "failed" });
      await Payment.updateOne({ valId: session.id }, record(order, "FAILED", { valId: session.id }), { upsert: true });
    }
    check(false, "Payment was not completed", 402);
  }
  const confirmed = await confirmPaidOrder(order.tranId);
  const cardType = session.payment_intent?.payment_method?.type;
  await Payment.updateOne({ valId: session.id }, record(order, "VALID", { valId: session.id, cardType }), { upsert: true });
  return confirmed;
}

export async function cancelPayment(orderId, email) {
  const order = await ownPendingOrder(orderId, email);
  if (order.status === "pending" && order.paymentStatus === "unpaid") {
    await Order.updateOne({ _id: order._id, status: "pending" }, { status: "failed" });
    await Payment.create(record(order, "CANCELLED"));
  }
  return { message: "Payment cancelled" };
}

export const myPayments = (buyerEmail) => Payment.find({ buyerEmail }).sort({ createdAt: -1 });

import { fillMonths, monthStart, monthGroup } from "../../utils/months.js";

export async function spendingSummary(buyerEmail) {
  const valid = { buyerEmail, status: "VALID" };
  const [monthly, byCategory] = await Promise.all([
    Payment.aggregate([{ $match: { ...valid, createdAt: { $gte: monthStart() } } }, { $group: { _id: monthGroup, amount: { $sum: "$amount" } } }]),
    Payment.aggregate([
      { $match: valid },
      { $lookup: { from: "batches", localField: "batchId", foreignField: "_id", as: "batch" } }, { $unwind: "$batch" },
      { $group: { _id: "$batch.category", amount: { $sum: "$amount" } } }, { $sort: { amount: -1 } },
    ]),
  ]);
  return { monthly: fillMonths(monthly), byCategory: byCategory.map((c) => ({ name: c._id, amount: c.amount })) };
}
