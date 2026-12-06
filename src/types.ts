export type ActiveView = 'journey' | 'archive' | 'prism' | 'custom' | 'saved';

export interface EraAnswer {
  id: string;
  authorName: string;
  authorIdentity: string;
  stance: string;
  content: string;
  upvotes: number;
  isAiGenerated?: boolean;
}

export interface ModernReplyEntry {
  id: string;
  userReply: string;
  askerMood: string;
  reaction: string;
  createdAt: string;
}

export interface EraQuestion {
  id: string;
  eraId: string;
  accessionNo: string;
  title: string;
  context: string;
  askerName: string;
  askerIdentity: string;
  topic: string;
  curatorialNote: string;
  answers: EraAnswer[];
  modernReplies?: ModernReplyEntry[];
  isAiGenerated?: boolean;
}

export interface EraProfile {
  id: string;
  indexLabel: string;
  yearLabel: string;
  name: string;
  subtitle: string;
  zeitgeistSummary: string;
  keywords: string[];
  artifacts: string;
  coreTension: string;
  imageUrl?: string;
  imageCaption: string;
  suggestedPersonas: string[];
  isCustom?: boolean;
}

export interface PrismRefraction {
  eraId: string;
  yearLabel: string;
  eraName: string;
  askerName: string;
  askerIdentity: string;
  reframedQuestion: string;
  topAnswerAuthor: string;
  topAnswerIdentity: string;
  topAnswerExcerpt: string;
  eraShiftNote: string;
}

export interface ZhihuReadingQuery {
  label: string;
  query: string;
  angle: string;
}

export interface ContemporaryPerspective {
  stance: string;
  persona: string;
  summary: string;
}

export interface ZhihuHotTopic {
  title: string;
  category: string;
  heatNote: string;
  searchQuery: string;
}

export interface GroundingSource {
  uri: string;
  title: string;
}

export interface PrismResult {
  id: string;
  modernQuestion: string;
  coreTheme: string;
  curatorialEssay: string;
  contemporaryPerspectives?: ContemporaryPerspective[];
  refractions: PrismRefraction[];
  zhihuReadingQueries?: ZhihuReadingQuery[];
  createdAt: string;
}
