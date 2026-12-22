import { adminCharts, adminStats, allUsers, setVerified, allBatches, allPayments } from "./admin.service.js";

export const getStats = async (req, res) => res.json({ ...(await adminStats()), ...(await adminCharts()) });
export const getUsers = async (req, res) => res.json(await allUsers());
export const verifyOperator = async (req, res) => { await setVerified(req.params.id, req.body.isVerified); res.json({ message: "Updated" }); };
export const getBatches = async (req, res) => res.json(await allBatches());
export const getPayments = async (req, res) => res.json(await allPayments());
