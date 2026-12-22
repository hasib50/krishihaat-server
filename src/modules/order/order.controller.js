import { createOrder, myOrders } from "./order.service.js";
export const postOrder = async (req, res) => res.status(201).json(await createOrder(req.body, req.account));
export const getMyOrders = async (req, res) => res.json(await myOrders(req.user.email));
