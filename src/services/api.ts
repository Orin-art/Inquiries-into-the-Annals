import type {
  ContemporaryPerspective,
  EraAnswer,
  EraProfile,
  EraQuestion,
  GroundingSource,
  PrismRefraction,
  ZhihuHotTopic,
  ZhihuReadingQuery,
} from '../types';

async function postJson<T>(url: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `请求失败（状态码 ${res.status}），请稍后重试。`);
  }
  return data;
}

export interface GeneratedQuestionPayload {
  title: string;
  context: string;
  askerName: string;
  askerIdentity: string;
  topic: string;
  curatorialNote: string;
  answers: Array<{
    authorName: string;
    authorIdentity: string;
    stance: string;
    content: string;
    upvotes: number;
  }>;
}

export async function generateEraQuestion(params: {
  eraName: string;
  eraYear: string;
  eraSummary: string;
  personaRole?: string;
  topicHint?: string;
}): Promise<GeneratedQuestionPayload> {
  return postJson<GeneratedQuestionPayload>('/api/era/generate-question', params);
}

export async function inviteContemporaryAnswer(params: {
  eraName: string;
  eraYear: string;
  questionTitle: string;
  questionContext: string;
  existingAuthors: string[];
  desiredPersona?: string;
}): Promise<Omit<EraAnswer, 'id' | 'isAiGenerated'>> {
  return postJson<Omit<EraAnswer, 'id' | 'isAiGenerated'>>('/api/era/invite-answer', params);
}

export async function sendModernReply(params: {
  eraId?: string;
  eraName: string;
  eraYear: string;
  questionTitle: string;
  askerName: string;
  askerIdentity: string;
  userReply: string;
}): Promise<{ askerMood: string; reaction: string }> {
  return postJson<{ askerMood: string; reaction: string }>('/api/era/modern-reply', params);
}

export async function refractModernQuestion(modernQuestion: string): Promise<{
  coreTheme: string;
  curatorialEssay: string;
  contemporaryPerspectives: ContemporaryPerspective[];
  refractions: PrismRefraction[];
  zhihuReadingQueries: ZhihuReadingQuery[];
}> {
  return postJson<{
    coreTheme: string;
    curatorialEssay: string;
    contemporaryPerspectives: ContemporaryPerspective[];
    refractions: PrismRefraction[];
    zhihuReadingQueries: ZhihuReadingQuery[];
  }>('/api/prism/refract', { modernQuestion });
}

export async function fetchLiveZhihuTopics(): Promise<{
  topics: ZhihuHotTopic[];
  sources: GroundingSource[];
  fetchedAt: string;
}> {
  const res = await fetch('/api/zhihu/hot-topics');
  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    topics?: ZhihuHotTopic[];
    sources?: GroundingSource[];
    fetchedAt?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || `拉取知乎热榜失败（状态码 ${res.status}）`);
  }
  return {
    topics: data.topics ?? [],
    sources: data.sources ?? [],
    fetchedAt: data.fetchedAt ?? '',
  };
}

export interface CustomEraResponse {
  eraName: string;
  yearLabel: string;
  subtitle: string;
  zeitgeistSummary: string;
  keywords: string[];
  question: GeneratedQuestionPayload;
}

export async function createCustomEra(params: {
  yearOrTime: string;
  locationOrWorld: string;
  personaHint?: string;
}): Promise<CustomEraResponse> {
  return postJson<CustomEraResponse>('/api/custom-era/create', params);
}

export function buildQuestionFromGenerated(
  eraId: string,
  yearLabel: string,
  payload: GeneratedQuestionPayload
): EraQuestion {
  const uid = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const shortYear = yearLabel.replace(/[^\dA-Za-z]/g, '').slice(0, 6) || 'ERA';
  return {
    id: `q-ai-${uid}`,
    eraId,
    accessionNo: `ACC. ${shortYear}.${String(Math.floor(Math.random() * 89) + 10)}`,
    title: payload.title,
    context: payload.context,
    askerName: payload.askerName,
    askerIdentity: payload.askerIdentity,
    topic: payload.topic,
    curatorialNote: payload.curatorialNote,
    isAiGenerated: true,
    answers: (payload.answers || []).map((a, idx) => ({
      id: `a-ai-${uid}-${idx}`,
      authorName: a.authorName,
      authorIdentity: a.authorIdentity,
      stance: a.stance,
      content: a.content,
      upvotes: Math.max(12, Number(a.upvotes) || 128),
      isAiGenerated: true,
    })),
  };
}

export function buildCustomEraProfile(
  indexNumber: number,
  data: CustomEraResponse
): { era: EraProfile; question: EraQuestion } {
  const id = `custom-${Date.now().toString(36)}`;
  const era: EraProfile = {
    id,
    indexLabel: String(indexNumber).padStart(2, '0'),
    yearLabel: data.yearLabel,
    name: data.eraName,
    subtitle: data.subtitle,
    zeitgeistSummary: data.zeitgeistSummary,
    keywords: data.keywords?.slice(0, 4) || ['自建时代', '亲历者切片'],
    artifacts: '用户自建时空切片 · 实时生成档案',
    coreTension: data.subtitle,
    imageCaption: `自建档案 · ${data.yearLabel} ${data.eraName}`,
    suggestedPersonas: ['当地普通从业者', '外来旅人或新移民', '该时代的年轻一代', '旧秩序的守望者'],
    isCustom: true,
  };
  const question = buildQuestionFromGenerated(id, data.yearLabel, data.question);
  return { era, question };
}
