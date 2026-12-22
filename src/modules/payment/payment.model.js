import mongoose from "mongoose";
const { ObjectId } = mongoose.Schema.Types;
const schema = new mongoose.Schema({
  orderId: { type: ObjectId, ref: "Order" }, batchId: { type: ObjectId, ref: "Batch" },
  tranId: String, valId: { type: String, unique: true, sparse: true }, // valId holds the Stripe session id
  amount: Number, currency: { type: String, default: "BDT" },
  status: { type: String, enum: ["VALID", "FAILED", "CANCELLED"], required: true },
  cardType: String, buyerEmail: String, operatorEmail: String, cropName: String,
}, { timestamps: true });
export default mongoose.model("Payment", schema);
