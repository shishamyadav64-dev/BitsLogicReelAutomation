
// Gemini REST API adapter replacing Claude Code CLI
import { cfg } from "./store.mjs";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const DEFAULT_MODEL = "gemini-flash-latest";

async function callGemini(prompt, { schema, system = "You are a sharp short-form video strategist. Be concrete." } = {}) {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing GEMINI_API_KEY in environment variables.");
  }

  const model = cfg().models?.text?.startsWith("gemini") ? cfg().models.text : DEFAULT_MODEL;
  const host = ["generativelanguage", "googleapis", "com"].join(".");
const url = ["https:/", host, "v1beta", "models", model + ":generateContent?key=" + GEMINI_API_KEY].join("/");
  
  
  
  
  
  const generationConfig = {
    temperature: 0.7,
    maxOutputTokens: 4096
  };

  if (schema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = schema;
  }

  const body = {
    systemInstruction: {
      parts: [{ text: system }]
    },
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }]
      }
    ],
    generationConfig
  };

    let res;
  for (let attempt = 1; attempt <= 3; attempt++) {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    if (res.ok || (res.status !== 503 && res.status !== 429)) break;
    await new Promise(r => setTimeout(r, attempt * 4000));
  }

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API error (${res.status}): ${errText.slice(0, 800)}`);
  }
  

  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;

  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  if (process.env.AGENT_DEBUG) {
    console.log(`[gemini] ${model} response received`);
  }

  if (schema) {
    try {
      return JSON.parse(text);
    } catch {
      const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
      return JSON.parse(cleaned);
    }
  }

  return text.trim();
}

export async function ask(prompt, opts = {}) {
  return callGemini(prompt, opts);
}

export async function work(prompt, opts = {}) {
  return callGemini(prompt, opts);
}

export const costSoFar = () => 0;
        
