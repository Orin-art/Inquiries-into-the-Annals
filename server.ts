import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  formatError,
  handleCreateCustomEra,
  handleGenerateQuestion,
  handleInviteAnswer,
  handleModernReply,
  handlePrismRefract,
  handleZhihuHotTopics,
} from './lib/ai.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function sendAiError(res: Response, err: unknown) {
  const { status, error } = formatError(err);
  if (status >= 500) {
    console.error('[AI API Error]', err);
  }
  res.status(status).json({ error });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Generate a new era-authentic question & contemporary answers
  app.post('/api/era/generate-question', async (req: Request, res: Response) => {
    try {
      const data = await handleGenerateQuestion(process.env, req.body);
      res.json(data);
    } catch (err) {
      sendAiError(res, err);
    }
  });

  // 2. Invite another contemporary from the same era to answer an existing question
  app.post('/api/era/invite-answer', async (req: Request, res: Response) => {
    try {
      const data = await handleInviteAnswer(process.env, req.body);
      res.json(data);
    } catch (err) {
      sendAiError(res, err);
    }
  });

  // 3. Modern visitor writes a reply -> Asker reacts from their era's worldview
  app.post('/api/era/modern-reply', async (req: Request, res: Response) => {
    try {
      const data = await handleModernReply(process.env, req.body);
      res.json(data);
    } catch (err) {
      sendAiError(res, err);
    }
  });

  // 4. Cross-Era Prism: Refract any modern/Zhihu question into 4 historical eras + contemporary Zhihu perspectives
  app.post('/api/prism/refract', async (req: Request, res: Response) => {
    try {
      const data = await handlePrismRefract(process.env, req.body);
      res.json(data);
    } catch (err) {
      sendAiError(res, err);
    }
  });

  // 4b. Curated / fresh Zhihu-style trending discussion topics
  app.get('/api/zhihu/hot-topics', async (_req: Request, res: Response) => {
    try {
      const data = await handleZhihuHotTopics(process.env);
      res.json(data);
    } catch (err) {
      sendAiError(res, err);
    }
  });

  // 5. Custom Era Slice Workshop: Let users create ANY historical or imagined era
  app.post('/api/custom-era/create', async (req: Request, res: Response) => {
    try {
      const data = await handleCreateCustomEra(process.env, req.body);
      res.json(data);
    } catch (err) {
      sendAiError(res, err);
    }
  });

  // Mount Vite middleware in dev, or serve static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distPath, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Chronicle of Questions server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
