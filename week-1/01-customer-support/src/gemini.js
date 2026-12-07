import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

export function connectGemini() {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  const model = process.env.GEMINI_MODEL?.trim();

  if (!apiKey || apiKey === 'your_gemini_api_key' ||
      !model || model === 'your_gemini_model_id') {
    throw new Error('Set GEMINI_API_KEY and GEMINI_MODEL before running the app.');
  }

  return { client: new GoogleGenAI({ apiKey, vertexai: false }), model };
}
