import Batch from "./batch.model.js";

const sorts = { "price-asc": { pricePerKg: 1 }, "price-desc": { pricePerKg: -1 }, "harvest-asc": { harvestDate: 1 } };

export async function listBatches({ search, category, district, sort, page, limit, available }) {
  const query = { status: "open" };
  if (available) query.availableKg = { $gt: 0 };
  if (search) {
    const safe = String(search).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [{ title: new RegExp(safe, "i") }, { cropName: new RegExp(safe, "i") }];
  }
  if (category) query.category = String(category);
  if (district) query.district = String(district);
  page = Math.max(1, Math.floor(Number(page)) || 1);
  limit = Math.min(50, Math.max(1, Math.floor(Number(limit)) || 9));
  const [batches, total] = await Promise.all([
    Batch.find(query).sort(sorts[sort] || { createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Batch.countDocuments(query),
  ]);
  return { batches, total, page, totalPages: Math.ceil(total / limit) };
}

export async function publicStats() {
  const [open] = await Batch.aggregate([
    { $match: { status: "open" } },
    { $group: { _id: null, batches: { $sum: 1 }, kgLeft: { $sum: "$availableKg" }, farms: { $addToSet: "$farmName" }, districts: { $addToSet: "$district" } } },
  ]);
  return { batches: open?.batches || 0, kgLeft: open?.kgLeft || 0, farms: open?.farms.length || 0, districts: open?.districts.length || 0 };
}

export const findBatch = (id) => Batch.findById(id);
