import mongoose from "mongoose";
const schema = new mongoose.Schema({
  cropId: { type: mongoose.Schema.Types.ObjectId, ref: "Crop", required: true },
  cropName: String, category: String,
  title: { type: String, required: true },
  description: String, image: String, district: String,
  harvestDate: { type: Date, required: true },
  totalKg: Number, availableKg: { type: Number, min: 0 },
  pricePerKg: Number, minOrderKg: Number, deliveryCharge: Number,
  status: { type: String, enum: ["open", "dispatched", "delivered", "cancelled"], default: "open" },
  operatorName: String, operatorEmail: String, farmName: String,
}, { timestamps: true });
export default mongoose.model("Batch", schema);
