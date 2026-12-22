import { listCrops, addCrop, editCrop, removeCrop } from "./crop.service.js";
export const getCrops = async (req, res) => res.json(await listCrops());
export const postCrop = async (req, res) => res.status(201).json(await addCrop(req.body));
export const patchCrop = async (req, res) => res.json(await editCrop(req.params.id, req.body));
export const deleteCrop = async (req, res) => { await removeCrop(req.params.id); res.json({ message: "Deleted" }); };
