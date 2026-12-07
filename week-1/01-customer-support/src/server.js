import { createApp } from './app.js';
import { connectGemini } from './gemini.js';

try {
  const { client, model } = connectGemini();
  const port = 3000;
  createApp(client, model).listen(port, '127.0.0.1', () => {
    console.log(`Support API listening on http://127.0.0.1:${port}`);
  });
} catch {
  console.error('Could not initialize Gemini. Check GEMINI_API_KEY and GEMINI_MODEL.');
  process.exitCode = 1;
}
