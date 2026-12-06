import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function handleAiError(res: Response, err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  if (message === 'GEMINI_API_KEY_MISSING') {
    res.status(503).json({
      error: 'AI 服务尚未配置密钥，请在环境设置中检查 GEMINI_API_KEY 后重试。',
    });
    return;
  }
  if (message.includes('429') || message.includes('RESOURCE_EXHAUSTED')) {
    res.status(429).json({
      error: '当前 AI 请求过于频繁或额度不足，请稍后再试。',
    });
    return;
  }
  if (message.includes('403') || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
    res.status(403).json({
      error: 'AI 密钥校验未通过，请检查 Settings > Secrets 中的 API Key 配置。',
    });
    return;
  }
  console.error('[Gemini API Error]', err);
  res.status(500).json({
    error: '生成时代问答时出现异常，请稍后重试。',
  });
}

function safeParseJson<T>(raw: string | undefined, fallbackMsg: string): T {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) {
    throw new Error(fallbackMsg);
  }
  try {
    return JSON.parse(trimmed) as T;
  } catch {
    const cleaned = trimmed.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned) as T;
  }
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 1. Generate a new era-authentic question & contemporary answers
  app.post('/api/era/generate-question', async (req: Request, res: Response) => {
    try {
      const { eraName, eraYear, eraSummary, personaRole, topicHint } = req.body as {
        eraName?: string;
        eraYear?: string;
        eraSummary?: string;
        personaRole?: string;
        topicHint?: string;
      };

      if (!eraName || !eraYear) {
        res.status(400).json({ error: '请提供有效的时代信息。' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `时代：${eraYear} · ${eraName}`,
        eraSummary ? `时代背景：${eraSummary}` : '',
        personaRole ? `指定提问者身份：${personaRole}` : '提问者身份：请自行设定一位极具时代质感与具体处境的普通人或亲历者',
        topicHint ? `想探讨的切口或主题：${topicHint}` : '主题：围绕该时代最具张力的生活困境、技术变革、人际关系或观念冲突',
        '',
        '请以「如果那个时代也有知乎」的思维实验，创作一条高水准的中文问答档案：',
        '1. 问题标题必须像真实生活在那个时代的人发出的真实困惑，有具体细节、有痛感或好奇心，不要像历史教科书出题，不要带穿越感（除非是未来时代）。',
        '2. 问题描述用第一人称写出具体处境（约 120-180 字）。',
        '3. 创作 2 位同时代不同阶层或立场的高赞回答（每位 180-280 字，语言有时代气息但现代读者完全顺畅易读，避免生硬文言文，注重具体物价、器物、行话与人情世故）。',
        '4. 附上一句策展人按语（curatorialNote，40-70 字），点出这个问题如何折射该时代的结构性变迁。',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            '你是《问纪》跨时代问答档案馆的首席策展人与社会史作家。你的写作兼具知乎高赞长文的犀利洞察与博物馆档案的克制优雅，绝不堆砌空洞套话，擅长从具体器物、生计账本与日常细节切入人性。',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: '时代原生问题标题，以问号结尾' },
              context: { type: Type.STRING, description: '提问者第一人称具体处境描述' },
              askerName: { type: Type.STRING, description: '提问者网名或称呼' },
              askerIdentity: { type: Type.STRING, description: '提问者在该时代的具体身份与地点' },
              topic: { type: Type.STRING, description: '简短四字或六字主题分类，例如 生计与技艺' },
              curatorialNote: { type: Type.STRING, description: '策展人历史按语' },
              answers: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    authorName: { type: Type.STRING },
                    authorIdentity: { type: Type.STRING },
                    stance: { type: Type.STRING, description: '简短立场标签，4-10字' },
                    content: { type: Type.STRING, description: '分2-3段的具体回答，段落间用换行分隔' },
                    upvotes: { type: Type.INTEGER },
                  },
                  required: ['authorName', 'authorIdentity', 'stance', 'content', 'upvotes'],
                },
              },
            },
            required: ['title', 'context', 'askerName', 'askerIdentity', 'topic', 'curatorialNote', 'answers'],
          },
        },
      });

      const parsed = safeParseJson<Record<string, unknown>>(response.text, 'Empty model output');
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 2. Invite another contemporary from the same era to answer an existing question
  app.post('/api/era/invite-answer', async (req: Request, res: Response) => {
    try {
      const { eraName, eraYear, questionTitle, questionContext, existingAuthors, desiredPersona } = req.body as {
        eraName?: string;
        eraYear?: string;
        questionTitle?: string;
        questionContext?: string;
        existingAuthors?: string[];
        desiredPersona?: string;
      };

      if (!eraName || !questionTitle) {
        res.status(400).json({ error: '缺少问题或时代上下文。' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `时代：${eraYear ?? ''} ${eraName}`,
        `问题：${questionTitle}`,
        questionContext ? `背景：${questionContext}` : '',
        existingAuthors?.length ? `已有答主：${existingAuthors.join('、')}（请避免雷同视角）` : '',
        desiredPersona
          ? `受邀答主指定身份：${desiredPersona}`
          : '请邀请一位与已有答主阶层、性别、行业或观念明显不同的同时代人来作答。',
        '',
        '请输出一条有血有肉、自带时代细节与独特立场的回答（约 200-300 字，分 2-3 自然段，用换行分隔）。',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            '你是《问纪》的跨时代社区模拟引擎。回答必须严格遵守提问者所处时代的历史认知边界，不使用后世才出现的词汇总览，语气真实自然，类似知乎高赞亲历者分享。',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              authorName: { type: Type.STRING },
              authorIdentity: { type: Type.STRING },
              stance: { type: Type.STRING, description: '6-10字核心观点提炼' },
              content: { type: Type.STRING },
              upvotes: { type: Type.INTEGER },
            },
            required: ['authorName', 'authorIdentity', 'stance', 'content', 'upvotes'],
          },
        },
      });

      const parsed = safeParseJson<Record<string, unknown>>(response.text, 'Empty invite answer');
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 3. Modern visitor writes a reply -> Asker reacts from their era's worldview
  app.post('/api/era/modern-reply', async (req: Request, res: Response) => {
    try {
      const { eraId, eraName, eraYear, questionTitle, askerName, askerIdentity, userReply } = req.body as {
        eraId?: string;
        eraName?: string;
        eraYear?: string;
        questionTitle?: string;
        askerName?: string;
        askerIdentity?: string;
        userReply?: string;
      };

      if (!userReply || !userReply.trim()) {
        res.status(400).json({ error: '请输入你想寄出的回应内容。' });
        return;
      }

      const isContemporary =
        eraId === 'ai-era-2026' || (eraYear ?? '').includes('2026');

      const ai = getAiClient();
      const prompt = isContemporary
        ? [
            `你是生活在「${eraYear ?? '公元 2026 年'} ${eraName ?? '当代 AI 时代'}」的提问者：${askerName ?? '匿名问者'}（${askerIdentity ?? '亲历者'}）。`,
            `你刚刚在问答社区提出的问题是：「${questionTitle ?? ''}」`,
            `现在你收到了一位 2026 年同代读者的真诚回应：\n“${userReply.trim()}”`,
            '',
            '请站在你的当代处境、职业经验与情绪状态里，对这位同代人的建议或共鸣做出真实自然的回复（100-170 字）。',
          ].join('\n')
        : [
            `你是生活在「${eraYear ?? ''} ${eraName ?? ''}」的提问者：${askerName ?? '匿名问者'}（${askerIdentity ?? '亲历者'}）。`,
            `你刚刚提出的问题是：「${questionTitle ?? ''}」`,
            `现在你意外收到了一封来自 2026 年现代访客的跨时空回信：\n“${userReply.trim()}”`,
            '',
            '请完全站在你所处时代的认知框架、生活经验和情感状态里，对这封奇怪又引人深思的回信做出真实回应（100-170 字）。',
            '如果对方提到了你时代尚不存在的事物，请自然流露出困惑或用你时代的概念去误读/类比；如果对方道出了普世人心，请产生真诚共鸣。',
          ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction: '你是沉浸在特定历史或未来时代中的普通提问者，语气克制、真诚、有血有肉，不打破时代人设。',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              askerMood: { type: Type.STRING, description: '2-5字情绪状态，如 愕然而思、半信半疑、如释重负' },
              reaction: { type: Type.STRING, description: '提问者对这封跨时空回信的真实回应' },
            },
            required: ['askerMood', 'reaction'],
          },
        },
      });

      const parsed = safeParseJson<Record<string, unknown>>(response.text, 'Empty reaction');
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 4. Cross-Era Prism: Refract any modern/Zhihu question into contemporary Zhihu perspectives + 4 distinct eras + Zhihu reading links
  app.post('/api/prism/refract', async (req: Request, res: Response) => {
    try {
      const { modernQuestion } = req.body as { modernQuestion?: string };

      if (!modernQuestion || !modernQuestion.trim()) {
        res.status(400).json({ error: '请输入一个你想投射到不同时代的当代问题或知乎议题。' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `当代知乎议题 / 用户问题：「${modernQuestion.trim()}」`,
        '',
        '请完成一次“当代知乎对照 × 跨时代时空折射”分析：',
        '1. 先提炼当代知乎社区里围绕这个问题最典型的 2 种对立或互补视角（contemporaryPerspectives），写出各自立场标签、典型答主画像及 60-90 字核心观点。',
        '2. 再将这个问题背后的「人类底层困境或欲望」，通过时空折光镜投射到以下 4 个截然不同的历史时代：',
        '   - 公元前 430 年 · 雅典广场 (eraId: "athens-bc430")',
        '   - 公元 1082 年 · 北宋汴京 (eraId: "northern-song")',
        '   - 公元 1500 年 · 佛罗伦萨 (eraId: "florence-1500")',
        '   - 公元 1851 年 · 伦敦雾都 (eraId: "london-1851")',
        '   每个时代必须重新转译成「那个时代的人真正会问出的本土问题」，配一位具体提问者、一条高赞回答精华节选（80-120 字）及一句话时代变量注脚。',
        '3. 给出凝练的「跨时代母题」（coreTheme，8-16字）与「策展人综述」（curatorialEssay，110-160字）。',
        '4. 提供 3 个适合去知乎站内继续深入检索的真实知识关键词或延伸提问（zhihuReadingQueries），包含展示标题 label 和精确检索词 query，帮用户从历史对照回到知乎阅读真实高赞长文。',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            '你是《问纪》时空折光镜的总策划，擅长结合知乎社区的多元讨论生态与社会史比较进行思想实验。你的输出要兼具知乎高赞的犀利理性与历史纵深感。',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              coreTheme: { type: Type.STRING, description: '提炼出的跨时代核心母题' },
              curatorialEssay: { type: Type.STRING, description: '策展人跨时代对比洞察' },
              contemporaryPerspectives: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    stance: { type: Type.STRING, description: '简短立场名称，4-8字' },
                    persona: { type: Type.STRING, description: '典型当代知乎答主画像' },
                    summary: { type: Type.STRING, description: '该立场在当代讨论中的核心论点，60-90字' },
                  },
                  required: ['stance', 'persona', 'summary'],
                },
              },
              refractions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    eraId: { type: Type.STRING },
                    yearLabel: { type: Type.STRING },
                    eraName: { type: Type.STRING },
                    askerName: { type: Type.STRING },
                    askerIdentity: { type: Type.STRING },
                    reframedQuestion: { type: Type.STRING },
                    topAnswerAuthor: { type: Type.STRING },
                    topAnswerIdentity: { type: Type.STRING },
                    topAnswerExcerpt: { type: Type.STRING },
                    eraShiftNote: { type: Type.STRING, description: '一句话说明该时代变量如何重塑了这个问题' },
                  },
                  required: [
                    'eraId',
                    'yearLabel',
                    'eraName',
                    'askerName',
                    'askerIdentity',
                    'reframedQuestion',
                    'topAnswerAuthor',
                    'topAnswerIdentity',
                    'topAnswerExcerpt',
                    'eraShiftNote',
                  ],
                },
              },
              zhihuReadingQueries: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING, description: '延伸阅读主题标题' },
                    query: { type: Type.STRING, description: '知乎站内搜索关键词' },
                    angle: { type: Type.STRING, description: '简短说明（如 历史考据、经济学视角、社会学讨论）' },
                  },
                  required: ['label', 'query', 'angle'],
                },
              },
            },
            required: [
              'coreTheme',
              'curatorialEssay',
              'contemporaryPerspectives',
              'refractions',
              'zhihuReadingQueries',
            ],
          },
        },
      });

      const parsed = safeParseJson<Record<string, unknown>>(response.text, 'Empty prism output');
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 4b. Fetch live Zhihu Hot List / trending discussion topics via Gemini Google Search grounding
  app.get('/api/zhihu/hot-topics', async (_req: Request, res: Response) => {
    try {
      const ai = getAiClient();
      const prompt = [
        '请使用搜索工具检索今天或近期「知乎热榜」上最具社会讨论度、适合做跨时代纵深对比的 6 个真实知乎热议问题（涵盖科技、职场、教育、社会观念、经济或文化等）。',
        '请严格仅输出一个 JSON 对象（不要多余解释），格式如下：',
        '{"topics":[{"title":"知乎问题标题","category":"领域分类如科技或职场","heatNote":"简短讨论焦点说明(15-28字)","searchQuery":"知乎搜索词"}]}',
      ].join('\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            '你是《问纪》的知乎热榜采编助理，负责基于实时网络搜索结果整理真实存在的知乎热议议题，并以合法 JSON 返回。',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          tools: [{ googleSearch: {} }],
        },
      });

      const rawText = (response.text ?? '').trim();
      const jsonMatch = rawText.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('未能从搜索结果中解析出热榜列表');
      }

      const parsed = JSON.parse(jsonMatch[0]) as {
        topics?: Array<{
          title: string;
          category: string;
          heatNote: string;
          searchQuery: string;
        }>;
      };

      const groundingChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources = groundingChunks
        .map((chunk) => {
          const web = (chunk as { web?: { uri?: string; title?: string } }).web;
          if (!web?.uri) return null;
          return { uri: web.uri, title: web.title || web.uri };
        })
        .filter((item): item is { uri: string; title: string } => item !== null)
        .slice(0, 5);

      res.json({
        topics: (parsed.topics ?? []).slice(0, 6),
        sources,
        fetchedAt: new Date().toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      });
    } catch (err) {
      handleAiError(res, err);
    }
  });

  // 5. Custom Era Slice Workshop: Let users create ANY historical or imagined era
  app.post('/api/custom-era/create', async (req: Request, res: Response) => {
    try {
      const { yearOrTime, locationOrWorld, personaHint } = req.body as {
        yearOrTime?: string;
        locationOrWorld?: string;
        personaHint?: string;
      };

      if (!yearOrTime?.trim() || !locationOrWorld?.trim()) {
        res.status(400).json({ error: '请同时填写时间坐标与地点/世界设定。' });
        return;
      }

      const ai = getAiClient();
      const prompt = [
        `用户自定义的时间坐标：${yearOrTime.trim()}`,
        `地点或世界背景：${locationOrWorld.trim()}`,
        personaHint?.trim() ? `关注的人物或身份线索：${personaHint.trim()}` : '',
        '',
        '请为这个自定义时代创建一份《问纪》档案切片，包含：',
        '1. 时代名称（4-8字）、标准年份标号、一句时代副标题、一段简练的时代风貌速写（70-100字）以及 3 个时代关键词。',
        '2. 该时代最具代表性的 1 个首发问题（含提问者身份、第一人称背景描述、策展人按语）以及 2 条不同视角的时代回答（每条 160-240 字）。',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            '你是《问纪》档案馆的时空建档官。无论用户给定的是真实历史切面（如 1984 深圳蛇口、1924 民国上海）还是科幻假设世界（如 2400 火星穹顶），你都能构建出令人信服的日常生活细节与尖锐的“时代之问”。',
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              eraName: { type: Type.STRING },
              yearLabel: { type: Type.STRING },
              subtitle: { type: Type.STRING },
              zeitgeistSummary: { type: Type.STRING },
              keywords: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              question: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  context: { type: Type.STRING },
                  askerName: { type: Type.STRING },
                  askerIdentity: { type: Type.STRING },
                  topic: { type: Type.STRING },
                  curatorialNote: { type: Type.STRING },
                  answers: {
                    type: Type.ARRAY,
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        authorName: { type: Type.STRING },
                        authorIdentity: { type: Type.STRING },
                        stance: { type: Type.STRING },
                        content: { type: Type.STRING },
                        upvotes: { type: Type.INTEGER },
                      },
                      required: ['authorName', 'authorIdentity', 'stance', 'content', 'upvotes'],
                    },
                  },
                },
                required: ['title', 'context', 'askerName', 'askerIdentity', 'topic', 'curatorialNote', 'answers'],
              },
            },
            required: ['eraName', 'yearLabel', 'subtitle', 'zeitgeistSummary', 'keywords', 'question'],
          },
        },
      });

      const parsed = safeParseJson<Record<string, unknown>>(response.text, 'Empty custom era output');
      res.json(parsed);
    } catch (err) {
      handleAiError(res, err);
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
