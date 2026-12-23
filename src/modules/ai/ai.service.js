import { GoogleGenAI } from "@google/genai";
import Batch from "../batch/batch.model.js";
import { check } from "../../utils/check.js";

// Every provider gets the same chat: a list of { role: "user" | "model", text }
const gemini = (model) => async (chat, system) => {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { timeout: 10000 } });
  const result = await ai.models.generateContent({
    model, config: { systemInstruction: system, temperature: 0.6 },
    contents: chat.map((m) => ({ role: m.role, parts: [{ text: m.text }] })),
  });
  return result.text;
};

// Groq and Mistral both speak the OpenAI chat format
const openAiStyle = (url, key, model) => async (chat, system) => {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model, temperature: 0.6,
      messages: [{ role: "system", content: system }, ...chat.map((m) => ({ role: m.role === "model" ? "assistant" : "user", content: m.text }))],
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw Object.assign(new Error(await res.text()), { status: res.status });
  return (await res.json()).choices[0].message.content;
};

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Providers are tried in this order. A provider is skipped when its key is missing.
// The main Gemini model gets a quick second try because its first call is often just busy.
function providers() {
  const env = process.env;
  const models = [...new Set([env.GEMINI_MODEL, env.GEMINI_FALLBACK_MODEL, "gemini-flash-latest"].filter(Boolean))];
  const list = models.map((m, i) => [`gemini ${m}`, gemini(m), i === 0 ? 2 : 1]);
  if (env.GROQ_API_KEY) list.push(["groq", openAiStyle("https://api.groq.com/openai/v1/chat/completions", env.GROQ_API_KEY, env.GROQ_MODEL || "openai/gpt-oss-20b"), 1]);
  if (env.MISTRAL_API_KEY) list.push(["mistral", openAiStyle("https://api.mistral.ai/v1/chat/completions", env.MISTRAL_API_KEY, env.MISTRAL_MODEL || "mistral-small-latest"), 1]);
  return list;
}

// If one provider is busy, out of free tokens or down, the next one answers
async function ask(chat, system) {
  let last;
  for (const [name, run, tries] of providers()) {
    for (let attempt = 1; attempt <= tries; attempt++) {
      try {
        const text = await run(chat, system);
        if (text?.trim()) {
          console.log(`AI answered by ${name}`);
          return text;
        }
      } catch (err) {
        last = err;
        console.error(`AI error (${name}, try ${attempt}):`, err.status, String(err.message).slice(0, 200));
        if (attempt < tries) await wait(500);
      }
    }
  }
  const busy = [429, 503].includes(last?.status);
  throw Object.assign(new Error("The AI could not answer just now. Please try again."), { status: busy ? 429 : 503 });
}

const clean = (value, max) => String(value || "").trim().slice(0, max);

export async function chat(messages) {
  check(Array.isArray(messages) && messages.length > 0, "Send at least one message");
  const chat = messages.slice(-8).map((m) => ({ role: m.role === "model" ? "model" : "user", text: clean(m.text, 500) }));
  check(chat.at(-1).role === "user" && chat.at(-1).text, "Last message must be a question");

  const open = await Batch.find({ status: "open", availableKg: { $gt: 0 }, harvestDate: { $gt: new Date() } }).sort({ createdAt: -1 }).limit(40);
  const catalog = open.map((b) =>
    `id=${b._id} | ${b.title} | crop=${b.cropName} | district=${b.district} | ৳${b.pricePerKg}/kg | min ${b.minOrderKg} kg | ${b.availableKg} kg left | harvest ${b.harvestDate.toISOString().slice(0, 10)} | ${b.farmName}`).join("\n");

  const system = `You are the KrishiHaat Harvest Assistant, a friendly guide for buyers of farm produce in Bangladesh.
Only talk about KrishiHaat, its batches, crops, storage and simple recipes. Politely refuse anything else.
Recommend only batches from the list below. Never invent batches, prices or dates. If nothing fits, say so.
When you recommend a batch, write it as [Batch title](/batches/ID) using its exact id. Mention price per kg, kg left and harvest date.
Keep answers short: one or two friendly sentences, then one line for each batch. Plain text only, no other markdown. Reply in the language the buyer uses.

Open batches right now:
${catalog || "(none)"}`;
  const reply = await ask(chat, system);
  // the batches named in the answer, so the chat can show them as cards
  return { reply, batches: open.filter((b) => reply.includes(String(b._id))).slice(0, 4) };
}

export async function describeBatch({ cropName, district, keywords }) {
  const crop = clean(cropName, 80), place = clean(district, 80), notes = clean(keywords, 200);
  check(crop, "Choose a crop first");
  const prompt = `Write a short, honest product description (2 to 3 sentences, under 60 words) for a pre-order harvest batch.
Crop: ${crop}. District: ${place || "Bangladesh"}. Details from the farmer: ${notes || "none"}.
Do not invent certifications, prices or numbers. Plain text only.`;
  return ask([{ role: "user", text: prompt }], "You write clear, warm product descriptions for farmers selling produce on KrishiHaat.");
}
