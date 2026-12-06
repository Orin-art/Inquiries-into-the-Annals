import { useEffect, useState } from 'react';
import { Check, Copy, Download, FileText, Image as ImageIcon, Loader2, X } from 'lucide-react';
import type { PrismResult } from '../types';
import {
  buildZhihuMarkdownDraft,
  renderPrismPosterDataUrl,
  triggerFileDownload,
} from '../utils/exportPrism';

interface ExportPrismModalProps {
  prism: PrismResult | null;
  onClose: () => void;
}

export function ExportPrismModal({ prism, onClose }: ExportPrismModalProps) {
  const [tab, setTab] = useState<'poster' | 'markdown'>('poster');
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const markdownDraft = prism ? buildZhihuMarkdownDraft(prism) : '';

  useEffect(() => {
    if (!prism) return;
    let cancelled = false;
    setRendering(true);
    setRenderError(null);
    setPosterUrl(null);

    renderPrismPosterDataUrl(prism)
      .then((url) => {
        if (!cancelled) {
          setPosterUrl(url);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : '生成分享图失败，请重试。');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setRendering(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [prism]);

  useEffect(() => {
    if (!prism) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [prism, onClose]);

  if (!prism) return null;

  const safeSlug = prism.modernQuestion
    .replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '')
    .slice(0, 14) || '跨时代对照';

  function handleDownloadPoster() {
    if (!posterUrl) return;
    triggerFileDownload(posterUrl, `问纪-${safeSlug}.png`);
  }

  async function handleCopyMarkdown() {
    try {
      await navigator.clipboard.writeText(markdownDraft);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard write denied quietly
    }
  }

  function handleDownloadMarkdown() {
    const blob = new Blob([markdownDraft], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerFileDownload(url, `问纪-知乎草稿-${safeSlug}.md`);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#1C1917]/55 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-[#FBF9F5] border border-[#D6CEBE] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[#E4DDD2] flex items-center justify-between gap-4 bg-white">
          <div className="min-w-0">
            <h2
              id="export-modal-title"
              className="font-serif text-lg font-bold text-[#1C1917] truncate"
            >
              导出分享图与知乎回答草稿
            </h2>
            <p className="text-xs text-[#6B655D] truncate mt-0.5">
              「{prism.modernQuestion}」
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭导出窗口"
            className="p-2 text-[#57534E] hover:text-[#1C1917] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="px-6 py-3 border-b border-[#E4DDD2] bg-[#F3EFE8] flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex border border-[#D6CEBE] bg-[#FBF9F5] p-1">
            <button
              type="button"
              onClick={() => setTab('poster')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'poster'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" />
              <span>对比分享长图 (PNG)</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('markdown')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'markdown'
                  ? 'bg-[#1C1917] text-white'
                  : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>知乎回答草稿 (Markdown)</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {tab === 'poster' ? (
              <button
                type="button"
                disabled={!posterUrl || rendering}
                onClick={handleDownloadPoster}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>下载高清长图</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => void handleCopyMarkdown()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>已复制草稿</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>复制知乎草稿</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1C1917] bg-white border border-[#D6CEBE] hover:border-[#1C1917] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>下载 .md</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Preview Area */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'poster' ? (
            <div className="flex flex-col items-center">
              {rendering && (
                <div className="py-16 flex flex-col items-center gap-3 text-sm text-[#57534E]">
                  <Loader2 className="w-6 h-6 animate-spin text-[#1E3A8A]" />
                  <span>正在排版生成高清跨时代对照长图…</span>
                </div>
              )}
              {renderError && (
                <p
                  role="alert"
                  className="text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-4 py-3"
                >
                  {renderError}
                </p>
              )}
              {posterUrl && !rendering && (
                <div className="w-full max-w-[580px] border border-[#D6CEBE] bg-white">
                  <img
                    src={posterUrl}
                    alt={`${prism.modernQuestion} 跨时代对比分享长图`}
                    className="w-full h-auto block"
                  />
                </div>
              )}
            </div>
          ) : (
            <div>
              <p className="text-xs text-[#6B655D] mb-3">
                已按知乎长文阅读节奏排版好层级标题、引用块与延伸检索词，复制后可直接粘贴进知乎回答编辑器发布或二次润色。
              </p>
              <textarea
                readOnly
                rows={18}
                value={markdownDraft}
                className="w-full p-4 font-mono text-xs sm:text-sm leading-relaxed bg-white border border-[#D6CEBE] text-[#1C1917] focus:outline-none"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
