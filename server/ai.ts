import { GoogleGenAI } from '@google/genai';

let client: GoogleGenAI | undefined;

export const isAiConfigured = () => !!process.env.GEMINI_API_KEY;

export async function draftStory(image: Buffer, context: { eventName: string; date: string; currentStory: string }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('Google AI is not configured');
  client ??= new GoogleGenAI({ apiKey });

  const prompt = [
    'Write one short, warm memory for a personal photo archive.',
    'Use two or three sentences and at most 450 characters.',
    'Describe only what is visible and the supplied context; do not invent names, places, or events.',
    'Return plain text only, without a title, quotation marks, or markdown.',
    `Event: ${context.eventName}. Date: ${context.date}.`,
    context.currentStory ? `Existing note to improve: ${context.currentStory}` : '',
  ].filter(Boolean).join('\n');

  const response = await client.models.generateContent({
    model: process.env.GEMINI_MODEL || 'gemini-3-flash-preview',
    contents: [{
      role: 'user',
      parts: [
        { text: prompt },
        { inlineData: { mimeType: 'image/jpeg', data: image.toString('base64') } },
      ],
    }],
  });

  const story = (response.text ?? '').trim().replace(/\s+/g, ' ').slice(0, 500);
  if (!story) throw new Error('Google AI returned an empty draft');
  return story;
}