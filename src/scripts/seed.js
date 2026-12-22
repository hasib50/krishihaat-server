import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import Crop from "../modules/crop/crop.model.js";
import Batch from "../modules/batch/batch.model.js";
import Order from "../modules/order/order.model.js";
import Payment from "../modules/payment/payment.model.js";

const day = 86400000;
const ago = (days) => new Date(Date.now() - days * day);

const crops = [
  ["Himsagar Mango", "Fruit", "May to July"], ["Langra Mango", "Fruit", "June to July"], ["Bombai Lychee", "Fruit", "May to June"],
  ["Chinigura Rice", "Rice & Grain", "November to January"], ["Katarivog Rice", "Rice & Grain", "November to December"],
  ["Padma Hilsa", "Fish", "June to October"], ["Sundarbans Khalisha Honey", "Honey & Dairy", "March to May"],
  ["Khejur Gur", "Honey & Dairy", "December to February"], ["Bogura Red Chili", "Spice", "December to March"],
  ["Winter Vegetable Box", "Vegetable", "November to February"], ["Diamond Potato", "Vegetable", "January to March"],
  ["Amrapali Mango", "Fruit", "June to August"], ["Honeyqueen Pineapple", "Fruit", "June to September"], ["Rui Fish", "Fish", "All year"],
  ["Dried Turmeric", "Spice", "January to March"], ["Pure Cow Ghee", "Honey & Dairy", "All year"],
];
const operators = [
  { name: "Abdul Karim", email: "karim@krishihaat.com", farmName: "Barind Mango Growers" },
  { name: "Sultana Rahima", email: "sundarban@krishihaat.com", farmName: "Sundarban Mou & Matsya Samity" },
];
// crop, title, district, price, totalKg, soldKg, status, days until harvest, operator
const rows = [
  ["Himsagar Mango", "Rajshahi Himsagar 2027, early booking", "Rajshahi", 130, 600, 60, "open", 170, 0],
  ["Langra Mango", "Chapainawabganj Langra 2027", "Chapainawabganj", 120, 500, 0, "open", 190, 0],
  ["Himsagar Mango", "Rajshahi Himsagar 2026", "Rajshahi", 125, 300, 220, "delivered", -150, 0],
  ["Chinigura Rice", "Naogaon Chinigura, new season", "Naogaon", 145, 300, 300, "open", 6, 0],
  ["Chinigura Rice", "Chinigura for Eid, small batch", "Naogaon", 160, 150, 0, "open", 21, 0],
  ["Diamond Potato", "Munshiganj Diamond Potato", "Munshiganj", 32, 1000, 0, "open", 41, 1],
  ["Padma Hilsa", "Chandpur Hilsa, winter catch", "Chandpur", 1400, 200, 4, "open", 16, 1],
  ["Sundarbans Khalisha Honey", "Satkhira Khalisha Honey", "Satkhira", 820, 100, 40, "open", 30, 1],
  ["Khejur Gur", "Jashore Khejur Gur (nolen patali)", "Jashore", 320, 120, 80, "dispatched", -2, 1],
  ["Katarivog Rice", "Dinajpur Katarivog, first harvest", "Dinajpur", 95, 800, 300, "dispatched", -3, 0],
  ["Bogura Red Chili", "Bogura Red Chili, dry season", "Bogura", 280, 250, 90, "open", 45, 1],
  ["Bombai Lychee", "Dinajpur Bombai Lychee", "Dinajpur", 350, 200, 200, "delivered", -190, 1],
  ["Winter Vegetable Box", "Jashore Winter Vegetables", "Jashore", 60, 400, 50, "cancelled", 3, 1],
  ["Himsagar Mango", "Naogaon Himsagar, small lot", "Naogaon", 140, 200, 30, "open", 200, 0],
  ["Amrapali Mango", "Rajshahi Amrapali, late season", "Rajshahi", 110, 700, 120, "open", 210, 0],
  ["Honeyqueen Pineapple", "Madhupur Honeyqueen Pineapple", "Tangail", 70, 500, 150, "open", 95, 1],
  ["Rui Fish", "Mymensingh Pond Rui, fresh catch", "Mymensingh", 280, 300, 0, "open", 12, 1],
  ["Dried Turmeric", "Bogura Turmeric, sun dried", "Bogura", 210, 400, 80, "open", 60, 0],
  ["Pure Cow Ghee", "Pabna Pure Cow Ghee", "Pabna", 950, 120, 30, "open", 25, 1],
];
const buyers = [{ name: "Nadia Islam", email: "user@krishihaat.com" }, { name: "Tanvir Ahmed", email: "tanvir@krishihaat.com" }];
const methods = ["bKash", "VISA", "Nagad", "MasterCard"];

await connectDB();
await Promise.all([Crop, Batch, Order, Payment].map((m) => m.deleteMany()));
const cropDocs = Object.fromEntries((await Crop.insertMany(crops.map(([name, category, season]) => ({ name, category, season, description: `${name}, grown by farmer groups across Bangladesh.` })))).map((c) => [c.name, c]));

let n = 0;
for (const [cropName, title, district, price, total, sold, status, harvestIn, op] of rows) {
  const crop = cropDocs[cropName], owner = operators[op];
  const batch = await Batch.create({
    cropId: crop._id, cropName, category: crop.category, title, district, status, pricePerKg: price, totalKg: total, availableKg: total - sold,
    minOrderKg: 2, deliveryCharge: 80, harvestDate: new Date(Date.now() + harvestIn * day), createdAt: ago(Math.abs(harvestIn) + 20),
    description: `Fresh ${cropName} from ${district}, picked on harvest day and packed by ${owner.farmName}.`,
    operatorName: owner.name, operatorEmail: owner.email, farmName: owner.farmName,
  });
  if (!sold) continue;
  const first = Math.ceil(sold * 0.6);
  for (const [i, qty] of [first, sold - first].entries()) {
    if (qty <= 0) continue;
    n++;
    const buyer = buyers[i], cancelled = status === "cancelled", created = ago(n * 9 + 2);
    const order = await Order.create({
      batchId: batch._id, batchTitle: title, cropName, harvestDate: batch.harvestDate, operatorEmail: owner.email, farmName: owner.farmName,
      buyerName: buyer.name, buyerEmail: buyer.email, buyerPhone: "01711000000", deliveryAddress: "House 5, Road 2", deliveryDistrict: "Dhaka",
      quantityKg: qty, pricePerKg: price, deliveryCharge: 80, totalAmount: qty * price + 80, tranId: `SEED-${n}`, createdAt: created,
      status: cancelled ? "cancelled" : status === "open" ? "confirmed" : status, paymentStatus: cancelled ? "refund_pending" : "paid",
    });
    await Payment.create({
      orderId: order._id, batchId: batch._id, tranId: order.tranId, valId: `seed_session_${n}`, amount: order.totalAmount, status: "VALID",
      cardType: methods[n % methods.length], buyerEmail: buyer.email, operatorEmail: owner.email, cropName, createdAt: created,
    });
  }
}

// One pending and one failed order so every status has an example
const sample = await Batch.findOne({ title: "Chandpur Hilsa, winter catch" });
for (const [status, tran] of [["pending", "SEED-P1"], ["failed", "SEED-F1"]]) {
  const order = await Order.create({
    batchId: sample._id, batchTitle: sample.title, cropName: sample.cropName, harvestDate: sample.harvestDate, operatorEmail: sample.operatorEmail,
    farmName: sample.farmName, buyerName: buyers[0].name, buyerEmail: buyers[0].email, buyerPhone: "01711000000", deliveryAddress: "House 5, Road 2",
    deliveryDistrict: "Dhaka", quantityKg: 2, pricePerKg: sample.pricePerKg, deliveryCharge: 80, totalAmount: 2 * sample.pricePerKg + 80, status, tranId: tran,
  });
  if (status === "failed") await Payment.create({ orderId: order._id, batchId: sample._id, tranId: tran, amount: order.totalAmount, status: "CANCELLED", buyerEmail: buyers[0].email, operatorEmail: sample.operatorEmail, cropName: sample.cropName });
}
console.log(`Seeded ${crops.length} crops, ${rows.length} batches, ${n} paid orders`);
await mongoose.disconnect();
