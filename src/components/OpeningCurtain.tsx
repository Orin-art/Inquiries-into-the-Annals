import { useEffect, useState } from 'react';

interface OpeningCurtainProps {
  onComplete: () => void;
}

function TitleLockup() {
  return (
    <div className="relative inline-flex items-center justify-center px-7 sm:px-10 py-4 sm:py-5">
      {/* Architectural upper-left 「 corner bracket */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 w-5 h-5 sm:w-6 sm:h-6 border-t-[2.5px] border-l-[2.5px] border-[#9A7440]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-[5px] left-[5px] w-2.5 h-2.5 border-t border-l border-[#9A7440]/45"
      />

      {/* Architectural lower-right 」 corner bracket */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 w-5 h-5 sm:w-6 sm:h-6 border-b-[2.5px] border-r-[2.5px] border-[#9A7440]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[5px] right-[5px] w-2.5 h-2.5 border-b border-r border-[#9A7440]/45"
      />

      {/* Whisper-quiet 5-era chronological coordinates perched cleanly above the headline */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] tracking-[0.32em] text-[#9A8569]/85"
      >
        BC 430 · 1082 · 1500 · 1851 · 2026
      </span>

      <h1 className="font-serif text-xl sm:text-3xl lg:text-[38px] xl:text-[42px] font-bold text-[#1C1917] tracking-[0.05em] text-center leading-tight">
        <span>如果每个时代都有</span>
        <span className="text-[#1E3A8A]">知乎</span>
        <span>，人们会提出什么</span>
        <span className="text-[#8B472B]">问题？</span>
      </h1>
    </div>
  );
}

export function OpeningCurtain({ onComplete }: OpeningCurtainProps) {
  const [phase, setPhase] = useState<'idle' | 'slicing' | 'splitting'>('idle');

  // Lock page scroll while the opening curtain is present
  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, []);

  // Also allow Enter / Space keyboard activation for accessibility
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        triggerSplit();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  function triggerSplit() {
    if (phase !== 'idle') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onComplete();
      return;
    }

    setPhase('slicing');
    window.setTimeout(() => {
      setPhase('splitting');
    }, 180);
    window.setTimeout(() => {
      onComplete();
    }, 1220);
  }

  const isSplitting = phase === 'splitting';
  const isSlicing = phase === 'slicing' || isSplitting;

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="点击开启问纪时空巡游"
      onClick={triggerSplit}
      className="fixed inset-0 z-50 cursor-pointer select-none overflow-hidden focus:outline-none"
    >
      {/* UPPER HALF CURTAIN (y: 0 -> 50svh) */}
      <div
        className="opening-curtain-paper absolute inset-x-0 top-0 h-1/2 overflow-hidden will-change-transform"
        style={{
          transform: isSplitting ? 'translateY(-102%)' : 'translateY(0%)',
          transition: 'transform 1020ms cubic-bezier(0.76, 0, 0.24, 1)',
        }}
      >
        {/* Top-left ONLY brand label */}
        <div className="max-w-[1220px] mx-auto px-4 sm:px-8 h-16 flex items-center">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-7 h-7 grid place-items-center font-serif text-sm font-bold bg-[#382F28] text-[#F9F0DB] border border-[#382F28]"
            >
              问
            </span>
            <span className="font-serif text-[22px] font-bold tracking-tight text-[#1C1917]">
              问纪
            </span>
            <span className="text-[11px] tracking-[0.14em] text-[#7D6B58] border-l border-[#C9BA9F] pl-2.5">
              跨时代问答志
            </span>
          </div>
        </div>

        {/* Top 50% slice of the centered title lockup (with upper-left 「 bracket) */}
        <div className="absolute inset-x-0 top-0 h-[100svh] flex items-center justify-center px-6 pointer-events-none">
          <TitleLockup />
        </div>

        {/* Crisp split edge highlight along bottom of upper curtain */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[1px] bg-[#9E8869]/70 transition-opacity duration-200"
          style={{ opacity: isSlicing ? 1 : 0 }}
        />
      </div>

      {/* LOWER HALF CURTAIN (y: 50svh -> 100svh) */}
      <div
        className="opening-curtain-paper absolute inset-x-0 bottom-0 h-1/2 overflow-hidden will-change-transform"
        style={{
          transform: isSplitting ? 'translateY(102%)' : 'translateY(0%)',
          transition: 'transform 1020ms cubic-bezier(0.76, 0, 0.24, 1)',
        }}
      >
        {/* Bottom 50% slice of the EXACT SAME centered title lockup (with lower-right 」 bracket) */}
        <div className="absolute inset-x-0 bottom-0 h-[100svh] flex items-center justify-center px-6 pointer-events-none">
          <TitleLockup />
        </div>

        {/* Minimalist `click` indicator centered beneath the framed headline */}
        <div
          className="absolute inset-x-0 top-[76px] sm:top-[88px] flex flex-col items-center transition-opacity duration-200"
          style={{ opacity: isSlicing ? 0 : 1 }}
        >
          <span className="group inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full border border-[#BCA98A] bg-[#FBF6EA]/85 font-mono text-[11px] tracking-[0.26em] uppercase text-[#5C4B3B] shadow-[0_2px_0_rgba(196,177,142,0.55)] hover:border-[#382F28] hover:text-[#1C1917] transition-colors">
            <span className="w-1.5 h-1.5 rounded-full bg-[#32589B] animate-pulse" />
            <span>click</span>
          </span>
        </div>

        {/* Crisp split edge highlight along top of lower curtain */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[1px] bg-[#9E8869]/70 transition-opacity duration-200"
          style={{ opacity: isSlicing ? 1 : 0 }}
        />
      </div>

      {/* Horizontal golden-ink slice line flashing right across the middle of the text before parting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-[#8A7355] origin-center transition-all duration-200 ease-out"
        style={{
          transform: isSlicing ? 'scaleX(1)' : 'scaleX(0)',
          opacity: isSplitting ? 0 : isSlicing ? 0.75 : 0,
        }}
      />
    </div>
  );
}
