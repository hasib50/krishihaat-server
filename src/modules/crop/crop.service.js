import Crop from "./crop.model.js";
export const listCrops = () => Crop.find().sort("name");

import Batch from "../batch/batch.model.js";
import { check } from "../../utils/check.js";

const pick = (b) => Object.fromEntries(["name", "category", "image", "season", "description", "isActive"].filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));

export const addCrop = (body) => Crop.create(pick(body));

export async function editCrop(id, body) {
  const crop = await Crop.findByIdAndUpdate(id, pick(body), { new: true, runValidators: true });
  check(crop, "Crop not found", 404);
  return crop;
}

export async function removeCrop(id) {
  check(!(await Batch.exists({ cropId: id })), "This crop is used by a batch. Make it inactive instead", 409);
  check(await Crop.findByIdAndDelete(id), "Crop not found", 404);
}
