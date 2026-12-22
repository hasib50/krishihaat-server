import { startCheckout, confirmPayment, cancelPayment, myPayments, spendingSummary } from "./payment.service.js";

export const checkout = async (req, res) => res.json(await startCheckout(req.body.orderId, req.user.email));
export const confirm = async (req, res) => res.json(await confirmPayment(req.query.session_id, req.user.email));
export const cancel = async (req, res) => res.json(await cancelPayment(req.body.orderId, req.user.email));
export const getMyPayments = async (req, res) => res.json(await myPayments(req.user.email));
export const getSummary = async (req, res) => res.json(await spendingSummary(req.user.email));
