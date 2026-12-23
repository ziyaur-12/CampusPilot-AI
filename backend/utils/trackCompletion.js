import AiUsage from "../models/AiUsage.js";

export async function trackCompletion(client, feature, options) {
  let response;
  try {
    response = await client.chat.completions.create(options);
    return response;
  } finally {
    if (AiUsage.db.readyState === 1) {
      const day = new Date().toISOString().slice(0, 10);
      try {
        await AiUsage.updateOne({ day, feature }, { $inc: {
          requests: 1, failures: response ? 0 : 1, tokens: response?.usage?.total_tokens || 0,
        } }, { upsert: true });
      } catch {
        console.warn("AI usage counter unavailable");
      }
    }
  }
}
