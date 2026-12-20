import { GoogleGenAI } from "@google/genai";
import { config } from "../config/env.js";
import logger from "../utils/logger.js";

const ai = new GoogleGenAI({ apiKey: config.apiKey });

function sleep(ms) {
  return new Promise((res) => setTimeout(res, ms));
}

function isTransientError(err) {
  if (!err) return false;
  // Check common shapes: { error: { code, message, status } }, Error with message, or plain string
  const code = err?.error?.code ?? err?.code ?? err?.statusCode;
  const status = err?.error?.status ?? err?.status;
  const message =
    err?.error?.message ??
    err?.message ??
    (typeof err === "string" ? err : undefined);

  if (code === 503 || code === 429) return true;
  if (status === "UNAVAILABLE" || status === "RESOURCE_EXHAUSTED") return true;
  if (
    message &&
    /overload|overloaded|unavailable|try again later|rate limit|quota exceeded|resource exhausted/i.test(
      message,
    )
  )
    return true;
  return false;
}

export async function generateContent(prompt, model = "gemini-3.5-flash-lite") {
  const maxRetries = 5;
  const baseDelay = 2000;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: model,
        contents: prompt,
        generationConfig: {
          responseMimeType: "application/json",
        },
      });

      // Robustly extract text
      let text = "";
      if (typeof response === "string") {
        text = response;
      } else if (typeof response?.text === "function") {
        text = response.text();
      } else if (typeof response?.text === "string") {
        text = response.text;
      } else if (typeof response?.output_text === "string") {
        text = response.output_text;
      } else if (Array.isArray(response?.candidates)) {
        const parts = response.candidates[0]?.content?.parts || [];
        text = parts
          .map((p) => (typeof p === "string" ? p : p?.text || ""))
          .join("");
      }

      // Cleanup markdown
      text = text
        .replace(/^```json\s*/i, "")
        .replace(/```\s*$/i, "")
        .trim();

      return JSON.parse(text);
    } catch (error) {
      const errMsg = error?.message || String(error);
      const transient = isTransientError(error);

      if (!transient || attempt === maxRetries) {
        throw error;
      }

      let delay = baseDelay * Math.pow(2, attempt - 1);
      logger.warn(
        `Transient error/quota exceeded. Retrying in ${Math.round(delay / 1000)}s...`,
      );
      await sleep(delay);
    }
  }
}
