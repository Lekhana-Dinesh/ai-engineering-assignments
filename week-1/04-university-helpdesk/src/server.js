import 'dotenv/config';
import { ChatGoogle } from '@langchain/google/node';
import { createApp, createCourseAgent } from './app.js';

const apiKey = process.env.GEMINI_API_KEY?.trim();
const model = process.env.GEMINI_MODEL?.trim();
const port = Number(process.env.PORT ?? 3000);

if (!apiKey || apiKey === 'your_gemini_api_key' || !model || model === 'your_gemini_model_id') {
  console.error('Set GEMINI_API_KEY and GEMINI_MODEL in .env.');
  process.exit(1);
}
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  console.error('PORT must be an integer from 1 to 65535.');
  process.exit(1);
}

const llm = new ChatGoogle({ apiKey, model, platformType: 'gai', maxRetries: 0 });
const app = createApp(createCourseAgent(llm));
app.listen(port, '127.0.0.1', () => {
  console.log(`Listening at http://127.0.0.1:${port}`);
});
