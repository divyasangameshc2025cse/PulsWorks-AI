import {GoogleGenAI} from '@google/genai';

export async function analyzeContent(content) {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_AI_MODEL?.trim();

  if (!apiKey || !model) {
    const error = new Error("GEMINI_API_KEY and GEMINI_AI_MODEL must be configured.");
    error.code = "AI_NOT_CONFIGURED";
    throw error;
  }

  const ai = new GoogleGenAI({ apiKey });
  const response = await ai.models.generateContent({
    model,
    contents: content
  });

  return response.text;
}