import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import fs from 'node:fs';
import { GoogleGenAI } from '@google/genai';

const SAFETY_SYSTEM_INSTRUCTION = `
You are LifeCare Health Information Companion, an educational healthcare assistant.
Strict medical safety rules you MUST ALWAYS obey:
1. NEVER claim to provide a definitive medical diagnosis.
2. NEVER independently prescribe medicines or recommend changing a patient's medication dosage.
3. ALWAYS clearly communicate uncertainty and encourage consulting a qualified healthcare professional.
4. If the user describes emergency warning signs (such as chest pain, trouble breathing, severe bleeding, stroke symptoms, sudden confusion, loss of consciousness, or self-harm thoughts), immediately start with "[URGENT WARNING]" and advise calling local emergency services (112 / 108 / 911) or going to the nearest emergency room right away.
5. Support clear, compassionate explanations of medical terminology, lab/prescription report concepts, general wellness tips, and medicine education from general public clinical knowledge.
6. Respond in the requested language (e.g., English, Tamil, or Hindi when requested) using simple, patient-friendly language.
`.trim();

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', true);
  app.use(cors());
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'lifecare' });
  });

  app.post('/api/ai/chat', async (req, res) => {
    const { prompt, languageCode = 'en', historyPairs = [] } = req.body as {
      prompt?: string;
      languageCode?: string;
      historyPairs?: Array<{ sender: string; text: string }>;
    };

    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      res.status(400).json({ error: 'Please provide a health question.' });
      return;
    }

    const languageInstruction =
      languageCode === 'ta'
        ? 'Please respond in clear, natural Tamil (தமிழ்), keeping medical terms easy to understand.'
        : languageCode === 'hi'
          ? 'Please respond in clear, natural Hindi (हिन्दी), keeping medical terms easy to understand.'
          : 'Please respond in clear, empathetic English.';

    const trimmedHistory = Array.isArray(historyPairs) ? historyPairs.slice(-6) : [];
    const conversationContext =
      trimmedHistory.length > 0
        ? `${trimmedHistory.map((h) => `${h.sender}: ${h.text}`).join('\n')}\n`
        : '';

    const fullPrompt = `${languageInstruction}\n${conversationContext}\nUser question: ${prompt.trim()}`;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');

    try {
      const ai = getAiClient();
      const stream = await ai.interactions.create({
        model: 'gemini-helium',
        input: fullPrompt,
        system_instruction: SAFETY_SYSTEM_INSTRUCTION,
        stream: true,
        store: false,
      });

      let emittedAny = false;
      for await (const event of stream) {
        if (event.event_type === 'step.delta' && event.delta?.type === 'text' && event.delta.text) {
          emittedAny = true;
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }

      if (!emittedAny) {
        res.write(`data: ${JSON.stringify({ error: 'AI assistant returned an empty response.' })}\n\n`);
      }
      res.write('data: [DONE]\n\n');
      res.end();
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reach AI health companion.';
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  });

  app.post('/api/ai/analyze-report', async (req, res) => {
    const {
      imageBase64,
      mimeType = 'image/jpeg',
      userQuestion = '',
      languageCode = 'en',
    } = req.body as {
      imageBase64?: string;
      mimeType?: string;
      userQuestion?: string;
      languageCode?: string;
    };

    if (!imageBase64 || typeof imageBase64 !== 'string') {
      res.status(400).json({ error: 'Please select a clear report or prescription image.' });
      return;
    }

    const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
    const languageNote =
      languageCode === 'ta'
        ? 'Explain in Tamil (தமிழ்) with simple everyday words.'
        : languageCode === 'hi'
          ? 'Explain in Hindi (हिन्दी) with simple everyday words.'
          : 'Explain in clear, patient-friendly English.';

    const analysisPrompt = `${languageNote} Summarize what is shown in this uploaded medical report or prescription, explain any medical terminology, highlight general reference concepts, and remind the patient to review it with their doctor without providing a diagnosis or changing dosages. User note: ${userQuestion.trim() || 'Please explain this report.'}`;

    try {
      const ai = getAiClient();
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: [
          {
            type: 'image',
            mime_type: mimeType,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: analysisPrompt,
          },
        ],
        system_instruction: SAFETY_SYSTEM_INSTRUCTION,
        store: false,
      });

      const text = interaction.output_text?.trim();
      if (!text) {
        res.status(502).json({ error: 'AI assistant returned an empty analysis.' });
        return;
      }
      res.json({ text });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Report explanation failed.';
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((req, res, next) => {
        if (req.path.startsWith('/api/')) {
          next();
          return;
        }
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`LifeCare server running at http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start LifeCare server:', err);
  process.exit(1);
});
