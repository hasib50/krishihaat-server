import mongoose from "mongoose";
const schema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  category: { type: String, enum: ["Fruit", "Vegetable", "Rice & Grain", "Fish", "Honey & Dairy", "Spice"], required: true },
  image: String, season: String, description: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });
export default mongoose.model("Crop", schema);
