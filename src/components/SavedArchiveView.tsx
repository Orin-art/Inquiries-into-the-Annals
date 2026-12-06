import { useState } from 'react';
import { ArrowRight, Check, Copy, Download, Trash2 } from 'lucide-react';
import type { EraProfile, EraQuestion, PrismResult } from '../types';
import { ExportPrismModal } from './ExportPrismModal';

interface SavedArchiveViewProps {
  eras: EraProfile[];
  savedQuestions: EraQuestion[];
  savedPrisms: PrismResult[];
  onOpenQuestion: (eraId: string, questionId: string) => void;
  onRemoveSavedQuestion: (questionId: string) => void;
  onOpenPrism: (prism: PrismResult) => void;
  onRemoveSavedPrism: (prismId: string) => void;
}

export function SavedArchiveView({
  eras,
  savedQuestions,
  savedPrisms,
  onOpenQuestion,
  onRemoveSavedQuestion,
  onOpenPrism,
  onRemoveSavedPrism,
}: SavedArchiveViewProps) {
  const [tab, setTab] = useState<'questions' | 'prisms'>('questions');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [exportingPrism, setExportingPrism] = useState<PrismResult | null>(null);

  function getEraLabel(eraId: string): string {
    const found = eras.find((e) => e.id === eraId);
    return found ? `${found.yearLabel} · ${found.name}` : eraId;
  }

  async function handleCopyText(id: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard fallback ignored quietly
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10 lg:py-14 pb-20">
      <header className="pb-8 border-b border-[#E4DDD2] flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="font-mono text-xs tracking-widest text-[#78350F]">
            个人藏卷 · PERSONAL ARCHIVE
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1C1917] mt-2">
            我的问纪档案
          </h1>
          <p className="text-sm text-[#57534E] mt-2">
            保存在本机浏览器中的收藏问答与跨时代折射记录，可随时复读或复制摘录用于讨论与分享。
          </p>
        </div>

        {/* Clean segmented interactive filter control */}
        <div className="inline-flex border border-[#D6CEBE] bg-[#F3EFE8] p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('questions')}
            className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              tab === 'questions'
                ? 'bg-white text-[#1C1917]'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            收藏问答 ({savedQuestions.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('prisms')}
            className={`px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              tab === 'prisms'
                ? 'bg-white text-[#1C1917]'
                : 'text-[#57534E] hover:text-[#1C1917]'
            }`}
          >
            时空折射 ({savedPrisms.length})
          </button>
        </div>
      </header>

      {tab === 'questions' ? (
        <section className="mt-8">
          {savedQuestions.length === 0 ? (
            <div className="py-16 text-center border border-[#E4DDD2] bg-white px-6">
              <p className="font-serif text-lg text-[#1C1917]">尚未收藏任何时代问答</p>
              <p className="text-sm text-[#6B655D] mt-2">
                在「时代问答志」阅览任意问题时，点击右上角“收藏此问”即可归档于此。
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E4DDD2] border-t border-b border-[#E4DDD2]">
              {savedQuestions.map((q) => {
                const exportText = `【${getEraLabel(q.eraId)}】${q.title}\n提问者：${q.askerName}（${q.askerIdentity}）\n\n${q.context}\n\n策展按语：${q.curatorialNote}`;
                return (
                  <article
                    key={q.id}
                    className="py-6 flex flex-col md:flex-row md:items-start justify-between gap-6"
                  >
                    <div className="max-w-2xl">
                      <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B655D]">
                        <span className="font-mono tabular-nums">{q.accessionNo}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#78350F]">{getEraLabel(q.eraId)}</span>
                        <span aria-hidden="true">·</span>
                        <span>{q.topic}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{q.answers.length} 条回答</span>
                      </div>
                      <h2 className="font-serif text-xl font-bold text-[#1C1917] mt-2 leading-snug">
                        {q.title}
                      </h2>
                      <p className="text-sm text-[#57534E] mt-2 leading-relaxed line-clamp-2">
                        {q.curatorialNote}
                      </p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 self-start">
                      <button
                        type="button"
                        onClick={() => onOpenQuestion(q.eraId, q.id)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:text-[#172D6B] cursor-pointer whitespace-nowrap"
                      >
                        <span>全文阅览</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleCopyText(q.id, exportText)}
                        className="inline-flex items-center gap-1 text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
                      >
                        {copiedId === q.id ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#14532D]" />
                            <span>已复制</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>复制摘录</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveSavedQuestion(q.id)}
                        aria-label="移出档案"
                        className="text-xs text-[#8A8178] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      ) : (
        <section className="mt-8">
          {savedPrisms.length === 0 ? (
            <div className="py-16 text-center border border-[#E4DDD2] bg-white px-6">
              <p className="font-serif text-lg text-[#1C1917]">尚未收藏任何时空折射记录</p>
              <p className="text-sm text-[#6B655D] mt-2">
                前往「时空折光镜」输入一个当代问题，点击“收藏此组折射”即可永久保存对比结果。
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {savedPrisms.map((prism) => {
                const exportText = [
                  `【问纪 · 时空折光镜】${prism.modernQuestion}`,
                  `跨时代母题：${prism.coreTheme}`,
                  prism.curatorialEssay,
                  '',
                  ...prism.refractions.map(
                    (r) =>
                      `- ${r.yearLabel} ${r.eraName}（${r.askerIdentity}）：${r.reframedQuestion}`
                  ),
                ].join('\n');

                return (
                  <article key={prism.id} className="bg-white border border-[#E4DDD2] p-6 sm:p-8">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 pb-5 border-b border-[#E4DDD2]">
                      <div>
                        <div className="text-xs text-[#78350F] mb-1">
                          跨时代母题 · {prism.coreTheme}
                        </div>
                        <h2 className="font-serif text-xl font-bold text-[#1C1917]">
                          「{prism.modernQuestion}」
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-4 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExportingPrism(prism)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:text-[#172D6B] cursor-pointer whitespace-nowrap"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>导出长图 / 草稿</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPrism(prism)}
                          className="inline-flex items-center gap-1 text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
                        >
                          <span>在折光镜打开</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyText(prism.id, exportText)}
                          className="inline-flex items-center gap-1 text-xs text-[#57534E] hover:text-[#1C1917] cursor-pointer whitespace-nowrap"
                        >
                          {copiedId === prism.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-[#14532D]" />
                              <span>已复制</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>复制对比</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveSavedPrism(prism.id)}
                          aria-label="删除折射记录"
                          className="text-xs text-[#8A8178] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-5">
                      {prism.refractions.map((r, i) => (
                        <div key={`${r.eraId}-${i}`} className="text-sm">
                          <div className="font-mono text-xs text-[#8A8178]">
                            {r.yearLabel} · {r.eraName}
                          </div>
                          <p className="font-serif text-[#1C1917] mt-1 leading-snug">
                            {r.reframedQuestion}
                          </p>
                        </div>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <ExportPrismModal
        prism={exportingPrism}
        onClose={() => setExportingPrism(null)}
      />
    </div>
  );
}
