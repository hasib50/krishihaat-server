import { chat, describeBatch } from "./ai.service.js";

export const postChat = async (req, res) => res.json(await chat(req.body.messages));
export const postDescribe = async (req, res) => res.json({ description: await describeBatch(req.body) });
