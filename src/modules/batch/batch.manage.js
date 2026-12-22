import mongoose, { isValidObjectId } from "mongoose";
import Batch from "./batch.model.js";
import Crop from "../crop/crop.model.js";
import Order from "../order/order.model.js";
import { check } from "../../utils/check.js";

const numbers = ["totalKg", "pricePerKg", "minOrderKg", "deliveryCharge"];
const fields = ["title", "description", "image", "district", "harvestDate", ...numbers];

function clean(body) {
  const data = Object.fromEntries(fields.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));
  numbers.filter((f) => f in data).forEach((f) => check(Number(data[f]) > 0, `${f} must be a positive number`));
  if ("harvestDate" in data) check(new Date(data.harvestDate) > new Date(), "Harvest date must be in the future");
  return data;
}

async function ownBatch(id, email) {
  const batch = isValidObjectId(id) && (await Batch.findOne({ _id: id, operatorEmail: email }));
  check(batch, "Batch not found", 404);
  return batch;
}

export async function create(req, res) {
  check(req.account.isVerified, "Your account is not verified yet", 403);
  const crop = isValidObjectId(req.body.cropId) && (await Crop.findOne({ _id: req.body.cropId, isActive: true }));
  check(crop, "Choose an active crop");
  const data = clean(req.body);
  check(fields.filter((f) => f !== "image").every((f) => data[f]), "Please fill in all fields");
  const { name: operatorName, email: operatorEmail, farmName } = req.account;
  res.status(201).json(await Batch.create({
    ...data, image: data.image || crop.image, availableKg: data.totalKg, cropId: crop._id, cropName: crop.name, category: crop.category,
    operatorName, operatorEmail, farmName,
  }));
}

export async function update(req, res) {
  check(req.account.isVerified, "Your account is not verified yet", 403);
  const batch = await ownBatch(req.params.id, req.user.email);
  const data = clean(req.body);
  const sold = batch.totalKg - batch.availableKg;
  const totalKg = Number(data.totalKg ?? batch.totalKg);
  check(totalKg >= sold, `Total kg cannot be lower than the ${sold} kg already sold`);
  // availableKg in the filter stops a payment from being overwritten
  const updated = await Batch.findOneAndUpdate(
    { _id: batch._id, status: "open", availableKg: batch.availableKg },
    { ...data, availableKg: totalKg - sold }, { new: true, runValidators: true }
  );
  check(updated, "Batch is closed or has just changed. Try again", 409);
  res.json(updated);
}

export async function remove(req, res) {
  const batch = await ownBatch(req.params.id, req.user.email);
  const paid = await Order.exists({ batchId: batch._id, paymentStatus: { $ne: "unpaid" } });
  check(!paid, "This batch has paid orders", 409);
  const done = await Batch.deleteOne({ _id: batch._id, $expr: { $eq: ["$availableKg", "$totalKg"] } });
  check(done.deletedCount, "This batch has sold kg", 409);
  res.json({ message: "Deleted" });
}

const previous = { dispatched: "open", cancelled: "open", delivered: "dispatched" };

export async function changeStatus(req, res) {
  const next = req.body.status;
  check(Object.hasOwn(previous, next), "Invalid status");
  const { _id } = await ownBatch(req.params.id, req.user.email);
  await mongoose.connection.transaction(async (session) => {
    const batch = await Batch.findOneAndUpdate({ _id, status: previous[next] }, { status: next }, { session });
    check(batch, "This status change is not allowed", 409);
    const from = next === "delivered" ? "dispatched" : "confirmed";
    const change = next === "cancelled" ? { status: next, paymentStatus: "refund_pending" } : { status: next };
    await Order.updateMany({ batchId: _id, status: from }, change, { session });
  });
  res.json({ message: `Batch ${next}` });
}

export async function batchOrders(req, res) {
  const batch = await ownBatch(req.params.id, req.user.email);
  res.json(await Order.find({ batchId: batch._id }).sort({ createdAt: -1 }));
}

export const mine = async (req, res) => res.json(await Batch.find({ operatorEmail: req.user.email }).sort({ createdAt: -1 }));
