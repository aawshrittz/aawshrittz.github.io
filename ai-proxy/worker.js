/* Cloudflare Worker that holds the Groq key and forwards chat messages to Groq.
   Deploy it (free) and set two things in the Worker settings:
     secret  GROQ_API_KEY     = your Groq key (never put it in the website)
     var     ALLOWED_ORIGIN   = https://aawshrittz.github.io
   Then paste the Worker's URL into assets/js/ai.config.js as endpoint. */
const MODEL = "llama-3.3-70b-versatile";
const SYSTEM = "You are a friendly helper on a personal manga-style website. Keep answers short and kind.";

export default {
  async fetch(request, env) {
    const cors = {
      "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "https://aawshrittz.github.io",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "POST") return new Response("POST only", { status: 405, headers: cors });

    let body;
    try { body = await request.json(); } catch { return new Response("bad json", { status: 400, headers: cors }); }

    // only plain user and assistant messages; the system prompt is ours, not the visitor's
    const messages = [{ role: "system", content: SYSTEM }, ...(body.messages || [])
      .filter(m => m && (m.role === "user" || m.role === "assistant"))
      .slice(-12)
      .map(m => ({ role: m.role, content: String(m.content).slice(0, 2000) }))];

    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, messages, max_tokens: 500 }),
    });
    if (!res.ok) return new Response("AI unavailable", { status: 502, headers: cors });
    const data = await res.json();
    const reply = data?.choices?.[0]?.message?.content || "Sorry, I have no reply.";
    return new Response(JSON.stringify({ reply }), { headers: { ...cors, "Content-Type": "application/json" } });
  },
};
