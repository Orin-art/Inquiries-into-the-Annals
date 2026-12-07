/**
 * Shared AI service helper for both Tencent Cloud EdgeOne Pages Functions (`functions/api/*`)
 * and local Express development server (`server.ts`).
 *
 * Uses standard Web Fetch API (zero external dependencies) with DeepSeek as default provider,
 * compatible with any OpenAI-format endpoint via env overrides.
 */

export const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: JSON_HEADERS,
  });
}

export function optionsResponse() {
  return new Response(null, { status: 204, headers: JSON_HEADERS });
}

export class AiHttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function safeParseJson(raw, fallbackMsg = 'AI 返回内容为空') {
  const trimmed = String(raw ?? '').trim();
  if (!trimmed) {
    throw new AiHttpError(502, fallbackMsg);
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    const cleaned = trimmed
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    try {
      return JSON.parse(cleaned);
    } catch {
      const match = cleaned.match(/\{[\s\S]*\}/);
      if (match) {
        return JSON.parse(match[0]);
      }
      throw new AiHttpError(502, 'AI 返回数据格式解析失败，请稍后重试。');
    }
  }
}

/**
 * Call DeepSeek (default) or any OpenAI-compatible Chat Completions API in strict JSON mode.
 */
export async function callDeepSeekJson(env, { system, prompt, temperature = 0.75 }) {
  const apiKey = (env?.DEEPSEEK_API_KEY || env?.AI_API_KEY || '').trim();
  if (!apiKey) {
    throw new AiHttpError(
      503,
      '尚未配置 DEEPSEEK_API_KEY，请在腾讯云 EdgeOne Pages「设置 → 环境变量」中添加 DEEPSEEK_API_KEY 后重新部署。'
    );
  }

  const baseUrl = (env?.AI_BASE_URL || 'https://api.deepseek.com/v1').replace(/\/+$/, '');
  const model = (env?.AI_MODEL || 'deepseek-chat').trim();

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: `${system}\n请严格只输出合法的 JSON 对象，不要包含任何额外解释或 Markdown 代码块。` },
        { role: 'user', content: prompt },
      ],
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    if (res.status === 401 || res.status === 403) {
      throw new AiHttpError(403, 'DeepSeek API Key 校验失败，请检查环境变量 DEEPSEEK_API_KEY 是否正确。');
    }
    if (res.status === 402) {
      throw new AiHttpError(402, 'DeepSeek 账户余额不足，请前往 DeepSeek 开放平台确认额度。');
    }
    if (res.status === 429) {
      throw new AiHttpError(429, '当前 AI 请求过于频繁，请稍候几秒再试。');
    }
    throw new AiHttpError(502, `AI 接口调用失败（HTTP ${res.status}）${errText ? `：${errText.slice(0, 120)}` : ''}`);
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  return safeParseJson(content, 'DeepSeek 返回内容为空，请重试。');
}

export function formatError(err) {
  if (err instanceof AiHttpError) {
    return { status: err.status, error: err.message };
  }
  const msg = err instanceof Error ? err.message : String(err);
  return { status: 500, error: msg || '生成时代问答时出现异常，请稍后重试。' };
}

// ============================================================================
// 6 Domain Handlers (shared cleanly between EdgeOne Functions and Express)
// ============================================================================

export async function handleGenerateQuestion(env, body) {
  const { eraName, eraYear, eraSummary, personaRole, topicHint } = body || {};
  if (!eraName || !eraYear) {
    throw new AiHttpError(400, '请提供有效的时代信息。');
  }

  const prompt = [
    `时代：${eraYear} · ${eraName}`,
    eraSummary ? `时代背景：${eraSummary}` : '',
    personaRole ? `指定提问者身份：${personaRole}` : '提问者身份：请自行设定一位极具时代质感与具体处境的普通人或亲历者',
    topicHint ? `想探讨的切口或主题：${topicHint}` : '主题：围绕该时代最具张力的生活困境、技术变革、人际关系或观念冲突',
    '',
    '请以「如果那个时代也有知乎」的思维实验，创作一条高水准的中文问答档案：',
    '1. 问题标题必须像真实生活在那个时代的人发出的真实困惑，有具体细节、有痛感或好奇心，以问号结尾，不要带穿越感。',
    '2. 问题描述用第一人称写出具体处境（约 120-180 字）。',
    '3. 创作 2 位同时代不同阶层或立场的高赞回答（每位 180-280 字，段落间用 \\n\\n 分隔，语言有时代气息但现代读者完全顺畅易读，注重具体物价、器物、行话与人情世故）。',
    '4. 附上一句策展人按语（curatorialNote，40-70 字），点出这个问题如何折射该时代的结构性变迁。',
    '',
    '请严格输出如下 JSON 结构：',
    '{"title":"问题标题？","context":"第一人称处境描述","askerName":"提问者称呼","askerIdentity":"提问者具体身份与地点","topic":"四至六字主题分类","curatorialNote":"策展人按语","answers":[{"authorName":"答主名","authorIdentity":"答主身份","stance":"4-10字立场标签","content":"分2-3段的回答内容","upvotes":856}]}',
  ]
    .filter(Boolean)
    .join('\n');

  return callDeepSeekJson(env, {
    system:
      '你是《问纪》跨时代问答档案馆的首席策展人与社会史作家。你的写作兼具知乎高赞长文的犀利洞察与博物馆档案的克制优雅，绝不堆砌空洞套话，擅长从具体器物、生计账本与日常细节切入人性。',
    prompt,
  });
}

export async function handleInviteAnswer(env, body) {
  const { eraName, eraYear, questionTitle, questionContext, existingAuthors, desiredPersona } = body || {};
  if (!eraName || !questionTitle) {
    throw new AiHttpError(400, '缺少问题或时代上下文。');
  }

  const prompt = [
    `时代：${eraYear ?? ''} ${eraName}`,
    `问题：${questionTitle}`,
    questionContext ? `背景：${questionContext}` : '',
    existingAuthors?.length ? `已有答主：${existingAuthors.join('、')}（请避免雷同视角）` : '',
    desiredPersona
      ? `受邀答主指定身份：${desiredPersona}`
      : '请邀请一位与已有答主阶层、性别、行业或观念明显不同的同时代人来作答。',
    '',
    '请输出一条有血有肉、自带时代细节与独特立场的回答（约 200-300 字，分 2-3 自然段，用 \\n\\n 分隔）。',
    '严格输出如下 JSON 结构：',
    '{"authorName":"答主名","authorIdentity":"答主身份","stance":"6-10字核心观点提炼","content":"分段回答正文","upvotes":520}',
  ]
    .filter(Boolean)
    .join('\n');

  return callDeepSeekJson(env, {
    system:
      '你是《问纪》的跨时代社区模拟引擎。回答必须严格遵守提问者所处时代的历史认知边界，不使用后世才出现的词汇，语气真实自然，类似知乎高赞亲历者分享。',
    prompt,
  });
}

export async function handleModernReply(env, body) {
  const { eraId, eraName, eraYear, questionTitle, askerName, askerIdentity, userReply } = body || {};
  if (!userReply || !String(userReply).trim()) {
    throw new AiHttpError(400, '请输入你想寄出的回应内容。');
  }

  const isContemporary = eraId === 'ai-era-2026' || String(eraYear ?? '').includes('2026');

  const prompt = (
    isContemporary
      ? [
          `你是生活在「${eraYear ?? '公元 2026 年'} ${eraName ?? '当代 AI 时代'}」的提问者：${askerName ?? '匿名问者'}（${askerIdentity ?? '亲历者'}）。`,
          `你刚刚在问答社区提出的问题是：「${questionTitle ?? ''}」`,
          `现在你收到了一位 2026 年同代读者的真诚回应：\n“${String(userReply).trim()}”`,
          '',
          '请站在你的当代处境、职业经验与情绪状态里，对这位同代人的建议或共鸣做出真实自然的回复（100-170 字）。',
        ]
      : [
          `你是生活在「${eraYear ?? ''} ${eraName ?? ''}」的提问者：${askerName ?? '匿名问者'}（${askerIdentity ?? '亲历者'}）。`,
          `你刚刚提出的问题是：「${questionTitle ?? ''}」`,
          `现在你意外收到了一封来自 2026 年现代访客的跨时空回信：\n“${String(userReply).trim()}”`,
          '',
          '请完全站在你所处时代的认知框架、生活经验和情感状态里，对这封奇怪又引人深思的回信做出真实回应（100-170 字）。',
          '如果对方提到了你时代尚不存在的事物，请自然流露出困惑或用你时代的概念去误读/类比；如果对方道出了普世人心，请产生真诚共鸣。',
        ]
  )
    .concat([
      '',
      '请严格输出如下 JSON 结构：',
      '{"askerMood":"2-5字情绪状态，如 愕然而思、半信半疑、如释重负","reaction":"提问者的真实回应正文"}',
    ])
    .join('\n');

  return callDeepSeekJson(env, {
    system: '你是沉浸在特定历史或当代处境中的普通提问者，语气克制、真诚、有血有肉，不打破时代人设。',
    prompt,
  });
}

export async function handlePrismRefract(env, body) {
  const { modernQuestion } = body || {};
  if (!modernQuestion || !String(modernQuestion).trim()) {
    throw new AiHttpError(400, '请输入一个你想投射到不同时代的当代问题或知乎议题。');
  }

  const prompt = [
    `当代知乎议题 / 用户问题：「${String(modernQuestion).trim()}」`,
    '',
    '请完成一次“当代知乎对照 × 跨时代时空折射”分析：',
    '1. 先提炼当代知乎社区里围绕这个问题最典型的 2 种对立或互补视角（contemporaryPerspectives），写出各自立场标签、典型答主画像及 60-90 字核心观点。',
    '2. 再将这个问题背后的「人类底层困境或欲望」，通过时空折光镜投射到以下 4 个截然不同的历史时代（refractions 数组必须严格按顺序包含这 4 个时代，eraId 不得修改）：',
    '   - 公元前 430 年 · 雅典广场 (eraId: "athens-bc430")',
    '   - 公元 1082 年 · 北宋汴京 (eraId: "northern-song")',
    '   - 公元 1500 年 · 佛罗伦萨 (eraId: "florence-1500")',
    '   - 公元 1851 年 · 伦敦雾都 (eraId: "london-1851")',
    '   每个时代必须重新转译成「那个时代的人真正会问出的本土问题」，配一位具体提问者、一条高赞回答精华节选（80-120 字）及一句话时代变量注脚（eraShiftNote）。',
    '3. 给出凝练的「跨时代母题」（coreTheme，8-16字）与「策展人综述」（curatorialEssay，110-160字）。',
    '4. 提供 3 个适合去知乎站内继续深入检索的真实知识关键词或延伸提问（zhihuReadingQueries）。',
    '',
    '请严格输出如下 JSON 结构：',
    '{"coreTheme":"跨时代核心母题","curatorialEssay":"策展人综述","contemporaryPerspectives":[{"stance":"立场名","persona":"当代答主画像","summary":"核心论点"}],"refractions":[{"eraId":"athens-bc430","yearLabel":"公元前 430 年","eraName":"雅典广场","askerName":"提问者名","askerIdentity":"身份","reframedQuestion":"转译后的本土问题？","topAnswerAuthor":"答主名","topAnswerIdentity":"答主身份","topAnswerExcerpt":"高赞回答节选","eraShiftNote":"一句话时代变量注脚"}],"zhihuReadingQueries":[{"label":"延伸阅读标题","query":"知乎站内搜索词","angle":"视角标签如历史考据"}]}',
  ].join('\n');

  return callDeepSeekJson(env, {
    system:
      '你是《问纪》时空折光镜的总策划，擅长结合知乎社区的多元讨论生态与社会史比较进行思想实验。你的输出兼具知乎高赞的犀利理性与历史纵深感。',
    prompt,
  });
}

export async function handleZhihuHotTopics(env) {
  const prompt = [
    '请站在 2026 年当下中国知乎社区的真实讨论氛围里，策划并整理 6 个极具社会讨论度、且非常适合做“2400年跨时代纵深对比”的知乎热议风格问题。',
    '要求涵盖科技/AI、职场与阶层、教育与成长、经济与居住、婚恋代际、公共舆论或文化消费 6 个不同领域，每个问题都要像知乎热榜真实高赞问题一样具体、有争议、有切身痛感。',
    '',
    '请严格输出如下 JSON 结构：',
    '{"topics":[{"title":"知乎问题标题？","category":"领域分类如科技与AI","heatNote":"15-28字讨论焦点说明","searchQuery":"适合去知乎站内检索的关键词"}]}',
  ].join('\n');

  const parsed = await callDeepSeekJson(env, {
    system: '你是《问纪》的知乎热榜采编助理，深谙知乎高赞议题的提问质感与社会讨论焦点。',
    prompt,
    temperature: 0.9,
  });

  const now = new Date();
  const hh = String((now.getUTCHours() + 8) % 24).padStart(2, '0');
  const mm = String(now.getUTCMinutes()).padStart(2, '0');

  return {
    topics: Array.isArray(parsed.topics) ? parsed.topics.slice(0, 6) : [],
    sources: [],
    fetchedAt: `${hh}:${mm}`,
  };
}

export async function handleCreateCustomEra(env, body) {
  const { yearOrTime, locationOrWorld, personaHint } = body || {};
  if (!String(yearOrTime ?? '').trim() || !String(locationOrWorld ?? '').trim()) {
    throw new AiHttpError(400, '请同时填写时间坐标与地点/世界设定。');
  }

  const prompt = [
    `用户自定义的时间坐标：${String(yearOrTime).trim()}`,
    `地点或世界背景：${String(locationOrWorld).trim()}`,
    String(personaHint ?? '').trim() ? `关注的人物或身份线索：${String(personaHint).trim()}` : '',
    '',
    '请为这个自定义时代创建一份《问纪》档案切片，包含：',
    '1. 时代名称（4-8字）、标准年份标号、一句时代副标题、一段简练的时代风貌速写（70-100字）以及 3 个时代关键词。',
    '2. 该时代最具代表性的 1 个首发问题（含提问者身份、第一人称背景描述、策展人按语）以及 2 条不同视角的时代回答（每条 160-240 字，段落间用 \\n\\n 分隔）。',
    '',
    '请严格输出如下 JSON 结构：',
    '{"eraName":"时代名称","yearLabel":"年份标号","subtitle":"时代副标题","zeitgeistSummary":"时代风貌速写","keywords":["关键词1","关键词2","关键词3"],"question":{"title":"问题标题？","context":"第一人称处境描述","askerName":"提问者名","askerIdentity":"提问者身份","topic":"四至六字主题","curatorialNote":"策展人按语","answers":[{"authorName":"答主名","authorIdentity":"答主身份","stance":"立场标签","content":"分段回答内容","upvotes":640}]}}',
  ]
    .filter(Boolean)
    .join('\n');

  return callDeepSeekJson(env, {
    system:
      '你是《问纪》档案馆的时空建档官。无论用户给定的是真实历史切面（如 1984 深圳蛇口、1924 民国上海）还是科幻假设世界（如 2400 火星穹顶），你都能构建出令人信服的日常生活细节与尖锐的“时代之问”。',
    prompt,
  });
}
