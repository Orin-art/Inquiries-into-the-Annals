import { useEffect, useState } from 'react';
import { Compass, HelpCircle, Layers, MessageSquareText, Sparkles, X } from 'lucide-react';
import type { ActiveView } from '../types';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  savedCount: number;
}

const NAV_ITEMS: Array<{ id: ActiveView; label: string }> = [
  { id: 'journey', label: '时空巡游' },
  { id: 'archive', label: '时代问答志' },
  { id: 'prism', label: '时空折光镜' },
  { id: 'custom', label: '自建时代' },
  { id: 'saved', label: '我的档案' },
];

export function Header({ activeView, onNavigate, savedCount }: HeaderProps) {
  const isJourney = activeView === 'journey';
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    if (!showGuide) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowGuide(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuide]);

  return (
    <>
      <header
        className={`${
          isJourney
            ? 'fixed top-0 left-0 right-0 z-30 bg-[#F7EFDA]/65 backdrop-blur-md border-b border-[#6F513C]/18'
            : 'sticky top-0 z-30 bg-[#FBF9F5]/95 backdrop-blur-sm border-b border-[#E4DDD2]'
        } transition-colors duration-300`}
      >
        <div className="max-w-[1220px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
          {/* Zone 1: Editorial Seal + Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('journey')}
            className="group flex items-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
          >
            <span
              aria-hidden="true"
              className={`w-7 h-7 grid place-items-center font-serif text-sm font-bold border transition-colors ${
                isJourney
                  ? 'bg-[#382F28] text-[#F9F0DB] border-[#382F28] group-hover:bg-[#9E3B2E] group-hover:border-[#9E3B2E]'
                  : 'bg-[#1C1917] text-[#FBF9F5] border-[#1C1917] group-hover:bg-[#1E3A8A] group-hover:border-[#1E3A8A]'
              }`}
            >
              问
            </span>
            <span className="font-serif text-[22px] font-bold tracking-tight text-[#1C1917] group-hover:text-[#1E3A8A] transition-colors">
              问纪
            </span>
            <span className="hidden lg:inline-block text-[11px] tracking-[0.14em] text-[#7D6B58] border-l border-[#C9BA9F] pl-2.5">
              跨时代问答志
            </span>
          </button>

          {/* Zone 2: 5 concise single-line text navigation links */}
          <nav
            aria-label="主导航"
            className="hidden md:flex items-center gap-7 text-[13.5px] font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
                    isActive
                      ? isJourney
                        ? 'text-[#2D241E] font-semibold'
                        : 'text-[#1E3A8A] font-semibold'
                      : 'text-[#5C534A] hover:text-[#1C1917]'
                  }`}
                >
                  <span className="tabular-nums">
                    {item.label}
                    {item.id === 'saved' && savedCount > 0 ? ` (${savedCount})` : ''}
                  </span>
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-0 right-0 -bottom-[21px] h-[2.5px] transition-colors ${
                        isJourney ? 'bg-[#382F28]' : 'bg-[#1E3A8A]'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Guide Trigger + Harmonized Primary Action */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowGuide(true)}
              aria-label="查看展馆导览说明"
              className={`inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isJourney
                  ? 'border-[#BBA47E] bg-[#F9F0DB]/80 text-[#4A3B2F] hover:border-[#382F28] hover:text-[#1C1917]'
                  : 'border-[#E4DDD2] bg-white text-[#57534E] hover:border-[#1C1917] hover:text-[#1C1917]'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">展馆导览</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('prism')}
              className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-[13px] font-medium transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                isJourney
                  ? 'bg-[#382F28] text-[#F9F0DB] hover:bg-[#1E3A8A] shadow-[2px_2px_0_#BBA47E]'
                  : 'bg-[#1E3A8A] text-white hover:bg-[#172D6B]'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>发起跨时代提问</span>
            </button>
          </div>
        </div>

        {/* Compact mobile navigation row */}
        <nav
          aria-label="移动端导航"
          className={`flex md:hidden items-center justify-around border-t px-2 py-2 overflow-x-auto ${
            isJourney
              ? 'border-[#6F513C]/18 bg-[#F7EFDA]/85'
              : 'border-[#E4DDD2] bg-[#FBF9F5]'
          }`}
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-3 py-1 text-xs whitespace-nowrap shrink-0 transition-colors cursor-pointer tabular-nums ${
                  isActive ? 'text-[#1E3A8A] font-semibold underline underline-offset-4' : 'text-[#57534E]'
                }`}
              >
                {item.label}
                {item.id === 'saved' && savedCount > 0 ? ` (${savedCount})` : ''}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Lightweight Archival Exhibition Guide Modal */}
      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wenji-guide-title"
          onClick={() => setShowGuide(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1C1917]/50 backdrop-blur-[2px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl bg-[#F9F0DB] border border-[#BCA98A] shadow-[0_6px_0_#C4B18E,0_24px_60px_rgba(36,28,20,0.28)] overflow-hidden"
          >
            <div className="px-6 py-4 bg-[#FBF6EA] border-b border-[#DFD0B5] flex items-center justify-between gap-4">
              <div>
                <p className="font-mono text-[10px] tracking-[0.2em] text-[#78350F] uppercase">
                  EXHIBITION GUIDE · 问纪导览
                </p>
                <h2
                  id="wenji-guide-title"
                  className="font-serif text-xl font-bold text-[#1C1917] mt-1"
                >
                  如果每个时代都有知乎，人们会提出什么问题？
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="关闭导览"
                className="p-1.5 text-[#6D5B49] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-sm text-[#4C3D2F] leading-[1.8]">
                <strong>《问纪》</strong>是一座由 AI 驱动的跨时代问答档案馆。我们选取了人类信息与生产力剧变的五个历史坐标——从 2026 AI 时代逆流回溯至 1851 伦敦雾都、1500 佛罗伦萨、1082 北宋汴京与公元前 430 年雅典广场。
              </p>

              <div className="space-y-3 pt-1">
                <div className="p-3.5 bg-[#FBF6EA] border border-[#DFD0B5] flex items-start gap-3">
                  <Layers className="w-4 h-4 text-[#32589B] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-serif text-sm font-bold text-[#1C1917]">
                      01 · 滚轮时空巡游 & 3D 器物拆解
                    </p>
                    <p className="text-xs text-[#5C4D3E] mt-1 leading-relaxed">
                      在首页向下滚动鼠标滚轮，沿斜线依次展开 5 个时代的 3D 道路与代表载具；点击左下角「拆解时代器物」可展开机械与建筑零件爆炸图。
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-[#FBF6EA] border border-[#DFD0B5] flex items-start gap-3">
                  <MessageSquareText className="w-4 h-4 text-[#457668] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-serif text-sm font-bold text-[#1C1917]">
                      02 · 进入时代问答志 & 跨时空回信
                    </p>
                    <p className="text-xs text-[#5C4D3E] mt-1 leading-relaxed">
                      点击任意明信片进入完整问答页：可让 AI 生成新问题、邀请不同阶层的同时代人来答，还能以 2026 访客身份给古人寄出回信并收到 ta 的真实反应。
                    </p>
                  </div>
                </div>

                <div className="p-3.5 bg-[#FBF6EA] border border-[#DFD0B5] flex items-start gap-3">
                  <Sparkles className="w-4 h-4 text-[#AC5246] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-serif text-sm font-bold text-[#1C1917]">
                      03 · 时空折光镜 & 导出知乎长图/草稿
                    </p>
                    <p className="text-xs text-[#5C4D3E] mt-1 leading-relaxed">
                      输入任意当代困惑或一键拉取今日知乎热榜，瞬间折射到四个历史时代进行对照，并导出高清对比长图（PNG）或可直接发布的知乎 Markdown 草稿。
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowGuide(false);
                    onNavigate('prism');
                  }}
                  className="px-4 py-2 text-xs font-medium text-[#382F28] border border-[#BCA98A] bg-[#FBF6EA] hover:border-[#382F28] transition-colors cursor-pointer"
                >
                  去试试时空折光镜
                </button>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="px-5 py-2 text-xs font-semibold text-[#F9F0DB] bg-[#382F28] hover:bg-[#1E3A8A] shadow-[2px_2px_0_#C4B18E] transition-colors cursor-pointer"
                >
                  开始时空巡游
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
