import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Download,
  Loader2,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type { GroundingSource, PrismResult, ZhihuHotTopic } from '../types';
import { CURATED_ZHIHU_TOPICS } from '../data/eras';
import { fetchLiveZhihuTopics, refractModernQuestion } from '../services/api';
import { ExportPrismModal } from './ExportPrismModal';

interface PrismViewProps {
  initialInput: string;
  autoRunToken?: number;
  currentResult: PrismResult;
  onResultChange: (result: PrismResult) => void;
  isSaved: boolean;
  onToggleSave: (result: PrismResult) => void;
  onJumpToEra: (eraId: string) => void;
}

function buildZhihuSearchUrl(query: string): string {
  return `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(query)}`;
}

export function PrismView({
  initialInput,
  autoRunToken = 0,
  currentResult,
  onResultChange,
  isSaved,
  onToggleSave,
  onJumpToEra,
}: PrismViewProps) {
  const [questionInput, setQuestionInput] = useState(
    initialInput || currentResult.modernQuestion
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Collapsible Zhihu Hot List drawer (keeps above-the-fold razor clean)
  const [showHotList, setShowHotList] = useState(false);
  const [zhihuTopics, setZhihuTopics] = useState<ZhihuHotTopic[]>(CURATED_ZHIHU_TOPICS);
  const [isLiveFeed, setIsLiveFeed] = useState(false);
  const [fetchedAt, setFetchedAt] = useState<string>('');
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>([]);
  const [loadingTopics, setLoadingTopics] = useState(false);
  const [topicsError, setTopicsError] = useState<string | null>(null);

  // Result view tab: separate 4-era grid from contemporary Zhihu viewpoints & reading links
  const [resultTab, setResultTab] = useState<'eras' | 'zhihu'>('eras');
  const [exportingPrism, setExportingPrism] = useState<PrismResult | null>(null);

  useEffect(() => {
    if (initialInput) {
      setQuestionInput(initialInput);
    }
  }, [initialInput]);

  useEffect(() => {
    if (autoRunToken > 0 && initialInput.trim()) {
      void runRefraction(initialInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRunToken]);

  async function runRefraction(promptText: string) {
    const trimmed = promptText.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    setShowHotList(false);
    try {
      const data = await refractModernQuestion(trimmed);
      const next: PrismResult = {
        id: `prism-${Date.now().toString(36)}`,
        modernQuestion: trimmed,
        coreTheme: data.coreTheme,
        curatorialEssay: data.curatorialEssay,
        contemporaryPerspectives: data.contemporaryPerspectives,
        refractions: data.refractions,
        zhihuReadingQueries: data.zhihuReadingQueries,
        createdAt: new Date().toLocaleDateString('zh-CN', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
      };
      onResultChange(next);
      setResultTab('eras');
    } catch (err) {
      setError(err instanceof Error ? err.message : '时空折射请求失败，请稍后重试。');
    } finally {
      setLoading(false);
    }
  }

  async function handleFetchLiveZhihuTopics() {
    if (loadingTopics) return;
    setLoadingTopics(true);
    setTopicsError(null);
    setShowHotList(true);
    try {
      const data = await fetchLiveZhihuTopics();
      if (data.topics.length > 0) {
        setZhihuTopics(data.topics);
        setGroundingSources(data.sources);
        setFetchedAt(data.fetchedAt);
        setIsLiveFeed(true);
      } else {
        setTopicsError('本次未检索到足够的热榜议题，已保留常青议题列表。');
      }
    } catch (err) {
      setTopicsError(
        err instanceof Error ? err.message : '拉取最新知乎热榜失败，请稍后重试。'
      );
    } finally {
      setLoadingTopics(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runRefraction(questionInput);
  }

  return (
    <div className="max-w-[1140px] mx-auto px-4 sm:px-8 py-10 lg:py-14 pb-24">
      {/* 1. Focused Single-Purpose Input Hero */}
      <section className="max-w-3xl pb-10 border-b border-[#E4DDD2]">
        <p className="font-mono text-xs tracking-wider text-[#78350F]">
          时空折光镜
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1C1917] leading-[1.24] mt-2">
          一个当代问题，放进四个时代会怎么被提问？
        </h1>
        <p className="text-[15px] text-[#57534E] leading-[1.8] mt-3">
          输入你的困惑或知乎热议题，对照不同时代的人如何在各自的技术与处境下提出相似的问题。
        </p>

        <form onSubmit={handleSubmit} className="mt-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={questionInput}
              onChange={(e) => setQuestionInput(e.target.value)}
              placeholder="输入一个当代问题或粘贴知乎问题标题…"
              className="flex-1 px-4 py-3 text-[15px] bg-white border border-[#D6CEBE] text-[#1C1917] placeholder:text-[#9A9186] focus:outline-none focus:border-[#1E3A8A]"
            />
            <button
              type="submit"
              disabled={loading || !questionInput.trim()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>正在折射…</span>
                </>
              ) : (
                <span>开始折射</span>
              )}
            </button>
          </div>

          {/* Quiet secondary trigger for Zhihu Hot List */}
          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[#57534E]">
            <button
              type="button"
              onClick={() => setShowHotList((prev) => !prev)}
              className="inline-flex items-center gap-1 font-medium text-[#1C1917] hover:text-[#1E3A8A] transition-colors cursor-pointer"
            >
              <span>从知乎热议中挑选</span>
              {showHotList ? (
                <ChevronUp className="w-3.5 h-3.5" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => void handleFetchLiveZhihuTopics()}
              disabled={loadingTopics}
              className="inline-flex items-center gap-1.5 text-[#1E3A8A] hover:underline disabled:opacity-60 cursor-pointer"
            >
              {loadingTopics ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>正在拉取今日知乎热榜…</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>联网拉取今日知乎热榜</span>
                </>
              )}
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 flex items-center justify-between gap-4 px-4 py-3 text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA]"
            >
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void runRefraction(questionInput)}
                className="inline-flex items-center gap-1 text-xs font-medium underline cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重试</span>
              </button>
            </div>
          )}
        </form>

        {/* Collapsible Zhihu Hot Topics Panel */}
        {showHotList && (
          <div className="mt-6 p-5 bg-[#F3EFE8] border border-[#DFD7C8]">
            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#DFD7C8] text-xs text-[#6B655D]">
              <span className="font-medium text-[#1C1917]">
                {isLiveFeed && fetchedAt
                  ? `今日知乎热榜（${fetchedAt} 更新）`
                  : '精选知乎常青议题'}
              </span>
              <span>点击任意一条直接折射</span>
            </div>

            {topicsError && (
              <p role="alert" className="mt-3 text-xs text-[#991B1B]">
                {topicsError}
              </p>
            )}

            <div className="divide-y divide-[#DFD7C8]">
              {zhihuTopics.map((topic, idx) => (
                <div
                  key={`${topic.title}-${idx}`}
                  className="py-3 flex items-baseline justify-between gap-4"
                >
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => {
                      setQuestionInput(topic.title);
                      void runRefraction(topic.title);
                    }}
                    className="text-left text-sm text-[#1C1917] hover:text-[#1E3A8A] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <span className="font-mono text-xs text-[#8A8178] mr-2.5 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <span className="font-serif font-medium">{topic.title}</span>
                  </button>

                  <a
                    href={buildZhihuSearchUrl(topic.searchQuery || topic.title)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-xs text-[#6B655D] hover:text-[#1E3A8A] whitespace-nowrap shrink-0"
                  >
                    <span>知乎</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </a>
                </div>
              ))}
            </div>

            {isLiveFeed && groundingSources.length > 0 && (
              <div className="mt-3 pt-2.5 border-t border-[#DFD7C8] flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#8A8178]">
                <span>来源：</span>
                {groundingSources.map((src, i) => (
                  <a
                    key={`${src.uri}-${i}`}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline hover:text-[#1E3A8A] truncate max-w-[180px]"
                  >
                    {src.title}
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 2. Clean Refraction Stage with 2-Tab View Separation */}
      <section
        className={`pt-10 transition-opacity duration-200 ${loading ? 'opacity-50' : 'opacity-100'}`}
      >
        {/* Result Summary Header */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 pb-7 border-b border-[#E4DDD2]">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#1E3A8A]">
              共同母题 · {currentResult.coreTheme}
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1C1917] mt-2 leading-snug">
              「{currentResult.modernQuestion}」
            </h2>
            <p className="mt-3.5 text-[15px] text-[#57534E] leading-[1.85]">
              {currentResult.curatorialEssay}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start shrink-0">
            <button
              type="button"
              onClick={() => setExportingPrism(currentResult)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span>导出长图 / 知乎草稿</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleSave(currentResult)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                isSaved
                  ? 'bg-[#1C1917] text-white border-[#1C1917]'
                  : 'bg-white text-[#1C1917] border-[#D6CEBE] hover:border-[#1C1917]'
              }`}
            >
              <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? '已收藏' : '收藏'}</span>
            </button>
          </div>
        </div>

        {/* Clean Segmented Switcher to Prevent Information Overload */}
        <div className="pt-6 pb-8 flex items-center justify-between gap-4">
          <div className="inline-flex border border-[#D6CEBE] bg-[#F3EFE8] p-1">
            <button
              type="button"
              onClick={() => setResultTab('eras')}
              className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                resultTab === 'eras'
                  ? 'bg-white text-[#1C1917]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              四个时代如何提问
            </button>
            <button
              type="button"
              onClick={() => setResultTab('zhihu')}
              className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                resultTab === 'zhihu'
                  ? 'bg-white text-[#1C1917]'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              当代知乎对照与深读
            </button>
          </div>
        </div>

        {/* Tab 1: Clean 4-Era Refraction Grid (Minimal Metadata per Card) */}
        {resultTab === 'eras' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
            {currentResult.refractions.map((item, idx) => (
              <article
                key={`${item.eraId}-${idx}`}
                className="bg-white border border-[#E4DDD2] p-6 sm:p-8 flex flex-col justify-between shadow-[0_3px_0_#EAE2D5] hover:border-[#C5B7A0] transition-colors"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs text-[#78350F]">
                    <span className="font-mono tabular-nums">
                      {item.yearLabel} · {item.eraName}
                    </span>
                    <button
                      type="button"
                      onClick={() => onJumpToEra(item.eraId)}
                      className="inline-flex items-center gap-0.5 text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <span>进入时代</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>

                  <h3 className="font-serif text-xl font-bold text-[#1C1917] leading-[1.45] mt-4">
                    {item.reframedQuestion}
                  </h3>

                  <p className="text-xs text-[#8A8178] mt-2">
                    提问者：{item.askerIdentity}
                  </p>

                  <p className="mt-5 pt-5 border-t border-[#EDE8DF] text-sm text-[#292524] leading-[1.85]">
                    {item.topAnswerExcerpt}
                  </p>
                </div>

                <div className="mt-5 space-y-3">
                  <p className="text-xs text-[#8A8178]">
                    —— {item.topAnswerAuthor} · {item.topAnswerIdentity}
                  </p>
                  {item.eraShiftNote && (
                    <p className="text-xs text-[#78350F] bg-[#FBF8F1] border-l-2 border-[#C7A777] px-3 py-2 leading-relaxed">
                      <span className="font-semibold">时代变量：</span>
                      {item.eraShiftNote}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          /* Tab 2: Contemporary Zhihu Perspectives & Deep Reading Links */
          <div className="space-y-10">
            {currentResult.contemporaryPerspectives &&
              currentResult.contemporaryPerspectives.length > 0 && (
                <div>
                  <div className="flex items-baseline justify-between gap-4 mb-4">
                    <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                      当代知乎社区的两种典型观点（2026 AI 时代）
                    </h3>
                    <button
                      type="button"
                      onClick={() => onJumpToEra('ai-era-2026')}
                      className="inline-flex items-center gap-0.5 text-xs text-[#1E3A8A] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      <span>进入当代 AI 时代</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {currentResult.contemporaryPerspectives.map((p, idx) => (
                      <div key={idx} className="p-6 bg-white border border-[#E4DDD2]">
                        <p className="text-sm font-semibold text-[#1E3A8A]">{p.stance}</p>
                        <p className="text-xs text-[#8A8178] mt-1">{p.persona}</p>
                        <p className="text-sm text-[#292524] leading-[1.85] mt-4">
                          {p.summary}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            {currentResult.zhihuReadingQueries &&
              currentResult.zhihuReadingQueries.length > 0 && (
                <div>
                  <div className="flex items-baseline justify-between gap-4 mb-4">
                    <h3 className="font-serif text-lg font-semibold text-[#1C1917]">
                      回到知乎站内延伸阅读
                    </h3>
                    <a
                      href={buildZhihuSearchUrl(currentResult.modernQuestion)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-0.5 text-xs text-[#1E3A8A] hover:underline whitespace-nowrap"
                    >
                      <span>检索原题</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  </div>

                  <div className="divide-y divide-[#E4DDD2] border-t border-b border-[#E4DDD2] bg-white">
                    {currentResult.zhihuReadingQueries.map((item, idx) => (
                      <a
                        key={`${item.query}-${idx}`}
                        href={buildZhihuSearchUrl(item.query)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-[#F3EFE8]/70 transition-colors group"
                      >
                        <div className="min-w-0">
                          <p className="text-xs text-[#78350F]">{item.angle}</p>
                          <p className="font-serif text-base font-medium text-[#1C1917] group-hover:text-[#1E3A8A] mt-0.5">
                            {item.label}
                          </p>
                        </div>
                        <ArrowUpRight className="w-4 h-4 text-[#8A8178] group-hover:text-[#1E3A8A] shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
          </div>
        )}
      </section>

      <ExportPrismModal
        prism={exportingPrism}
        onClose={() => setExportingPrism(null)}
      />
    </div>
  );
}
