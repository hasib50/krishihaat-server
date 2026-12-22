import { isValidObjectId } from "mongoose";
import { listBatches, findBatch, publicStats } from "./batch.service.js";

export const getBatches = async (req, res) => res.json(await listBatches(req.query));

export async function getBatch(req, res) {
  const batch = isValidObjectId(req.params.id) && (await findBatch(req.params.id));
  if (!batch) return res.status(404).json({ message: "Batch not found" });
  res.json(batch);
}

export const getPublicStats = async (req, res) => res.json(await publicStats());
