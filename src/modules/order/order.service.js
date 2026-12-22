import { randomUUID } from "node:crypto";
import mongoose, { isValidObjectId } from "mongoose";
import Order from "./order.model.js";
import Batch from "../batch/batch.model.js";
import { check } from "../../utils/check.js";

export async function createOrder(body, buyer) {
  const batch = isValidObjectId(body.batchId) && (await Batch.findById(body.batchId));
  check(batch, "Batch not found", 404);
  check(batch.status === "open" && batch.harvestDate > new Date(), "This batch is closed for orders");
  const kg = Number(body.quantityKg);
  check(Number.isInteger(kg) && kg >= batch.minOrderKg && kg <= batch.availableKg,
    `Quantity must be a whole number from ${batch.minOrderKg} to ${batch.availableKg} kg`);
  const { title: batchTitle, cropName, image, harvestDate, operatorEmail, farmName, pricePerKg, deliveryCharge } = batch;
  return Order.create({
    batchId: batch._id, batchTitle, cropName, image, harvestDate, operatorEmail, farmName, pricePerKg, deliveryCharge,
    buyerName: buyer.name, buyerEmail: buyer.email,
    buyerPhone: body.buyerPhone, deliveryAddress: body.deliveryAddress, deliveryDistrict: body.deliveryDistrict,
    quantityKg: kg, totalAmount: kg * pricePerKg + deliveryCharge, tranId: `KH-${randomUUID().slice(0, 18)}`,
  });
}

export const myOrders = (buyerEmail) => Order.find({ buyerEmail }).sort({ createdAt: -1 });

// Called by the payment module ONLY after SSLCommerz validation succeeds.
export async function confirmPaidOrder(tranId) {
  let result;
  await mongoose.connection.transaction(async (session) => {
    const order = await Order.findOne({ tranId }).session(session);
    check(order, "Order not found", 404);
    if (order.paymentStatus !== "unpaid") return (result = order); // repeated callback
    const batch = await Batch.findOneAndUpdate(
      { _id: order.batchId, status: "open", availableKg: { $gte: order.quantityKg } },
      { $inc: { availableKg: -order.quantityKg } },
      { new: true, session }
    );
    order.status = batch ? "confirmed" : "cancelled";
    order.paymentStatus = batch ? "paid" : "refund_pending";
    result = await order.save({ session });
  });
  return result;
}
