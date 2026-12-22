import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema({
  batchId: { type: ObjectId, ref: "Batch", required: true },
  batchTitle: String, cropName: String, image: String, harvestDate: Date,
  operatorEmail: String, farmName: String, buyerName: String, buyerEmail: String,
  buyerPhone: { type: String, required: true },
  deliveryAddress: { type: String, required: true },
  deliveryDistrict: { type: String, required: true },
  quantityKg: Number, pricePerKg: Number, deliveryCharge: Number, totalAmount: Number,
  status: { type: String, enum: ["pending", "confirmed", "dispatched", "delivered", "failed", "cancelled"], default: "pending" },
  paymentStatus: { type: String, enum: ["unpaid", "paid", "refund_pending"], default: "unpaid" },
  tranId: { type: String, unique: true },
}, { timestamps: true });
export default mongoose.model("Order", schema);
