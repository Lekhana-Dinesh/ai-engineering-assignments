import { connectGemini } from './gemini.js';

try {
  const { client, model } = connectGemini();
  const result = await client.models.generateContent({
    model,
    contents: 'Reply with the word Hello.'
  });
  if (!result.text?.trim()) {
    throw new Error('Gemini returned no text.');
  }
  console.log('Gemini connectivity verified.');
} catch {
  console.error('Gemini check failed. Check the API key, model ID, and network connection.');
  process.exitCode = 1;
}
