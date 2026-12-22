import { operatorStats, operatorCharts } from "./operator.service.js";
export const getStats = async (req, res) => res.json({ ...(await operatorStats(req.user.email)), ...(await operatorCharts(req.user.email)) });
