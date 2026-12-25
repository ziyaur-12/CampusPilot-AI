import AiUsage from "../models/AiUsage.js";

export async function trackCompletion(client, feature, options) {
  let response;
  try {
    const model = process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-20b";
    const { max_tokens = 2000, ...params } = options;
    const reasoning = model.startsWith("openai/gpt-oss-");
    response = await client.chat.completions.create({
      ...params, model,
      max_completion_tokens: max_tokens + (reasoning ? 1024 : 0),
      ...(reasoning && { reasoning_effort: "low" }),
    });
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
