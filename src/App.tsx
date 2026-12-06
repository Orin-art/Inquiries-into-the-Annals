import { useEffect, useState } from 'react';
import type { ActiveView, EraAnswer, EraProfile, EraQuestion, PrismResult } from './types';
import { INITIAL_ERAS, INITIAL_PRISM_EXAMPLE, INITIAL_QUESTIONS } from './data/eras';
import { Header } from './components/Header';
import { OpeningCurtain } from './components/OpeningCurtain';
import { TimeJourneyView } from './components/TimeJourneyView';
import { EraArchiveView } from './components/EraArchiveView';
import { PrismView } from './components/PrismView';
import { CustomEraView } from './components/CustomEraView';
import { SavedArchiveView } from './components/SavedArchiveView';

const STORAGE_KEY = 'wenji_chronicle_state_v2';

interface PersistedState {
  customEras: EraProfile[];
  aiQuestions: EraQuestion[];
  addedAnswers: Record<string, EraAnswer[]>;
  modernReplies: Record<
    string,
    Array<{ id: string; userReply: string; askerMood: string; reaction: string; createdAt: string }>
  >;
  upvotedAnswerIds: string[];
  savedQuestionIds: string[];
  savedPrisms: PrismResult[];
}

function loadPersisted(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedState;
  } catch {
    return null;
  }
}

export default function App() {
  const persisted = loadPersisted();

  const [activeView, setActiveView] = useState<ActiveView>('journey');
  const [showOpeningCurtain, setShowOpeningCurtain] = useState<boolean>(true);
  const [eras, setEras] = useState<EraProfile[]>(() => [
    ...INITIAL_ERAS,
    ...(persisted?.customEras ?? []),
  ]);

  const [questions, setQuestions] = useState<EraQuestion[]>(() => {
    const mergedSeed = INITIAL_QUESTIONS.map((q) => ({
      ...q,
      answers: [...q.answers, ...(persisted?.addedAnswers?.[q.id] ?? [])],
      modernReplies: persisted?.modernReplies?.[q.id] ?? [],
    }));
    const restoredAi = (persisted?.aiQuestions ?? []).map((q) => ({
      ...q,
      answers: [...q.answers, ...(persisted?.addedAnswers?.[q.id] ?? [])],
      modernReplies: persisted?.modernReplies?.[q.id] ?? q.modernReplies ?? [],
    }));
    return [...restoredAi, ...mergedSeed];
  });

  // Start on Athens Agora (BC 430) as the opening chapter of human public Q&A
  const [selectedEraId, setSelectedEraId] = useState<string>('athens-bc430');
  const [selectedQuestionId, setSelectedQuestionId] = useState<string>('q-at-1');

  const [upvotedAnswerIds, setUpvotedAnswerIds] = useState<Set<string>>(
    () => new Set(persisted?.upvotedAnswerIds ?? [])
  );
  const [savedQuestionIds, setSavedQuestionIds] = useState<Set<string>>(
    () => new Set(persisted?.savedQuestionIds ?? ['q-at-1', 'q-ns-1'])
  );

  const [currentPrism, setCurrentPrism] = useState<PrismResult>(INITIAL_PRISM_EXAMPLE);
  const [prismInputSeed, setPrismInputSeed] = useState<string>('');
  const [savedPrisms, setSavedPrisms] = useState<PrismResult[]>(
    () => persisted?.savedPrisms ?? [INITIAL_PRISM_EXAMPLE]
  );

  // Persist user-generated and saved archive items cleanly to localStorage
  useEffect(() => {
    try {
      const seedIds = new Set(INITIAL_QUESTIONS.map((q) => q.id));
      const seedAnswerCount: Record<string, number> = {};
      for (const q of INITIAL_QUESTIONS) {
        seedAnswerCount[q.id] = q.answers.length;
      }

      const addedAnswers: Record<string, EraAnswer[]> = {};
      const modernReplies: PersistedState['modernReplies'] = {};
      const aiQuestions: EraQuestion[] = [];

      for (const q of questions) {
        if (q.modernReplies && q.modernReplies.length > 0) {
          modernReplies[q.id] = q.modernReplies;
        }
        if (seedIds.has(q.id)) {
          const extras = q.answers.slice(seedAnswerCount[q.id] ?? 0);
          if (extras.length > 0) {
            addedAnswers[q.id] = extras;
          }
        } else {
          aiQuestions.push(q);
        }
      }

      const payload: PersistedState = {
        customEras: eras.filter((e) => e.isCustom),
        aiQuestions,
        addedAnswers,
        modernReplies,
        upvotedAnswerIds: Array.from(upvotedAnswerIds),
        savedQuestionIds: Array.from(savedQuestionIds),
        savedPrisms,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota issues quietly
    }
  }, [eras, questions, upvotedAnswerIds, savedQuestionIds, savedPrisms]);

  function handleSelectEra(eraId: string) {
    setSelectedEraId(eraId);
    const firstInEra = questions.find((q) => q.eraId === eraId);
    if (firstInEra) {
      setSelectedQuestionId(firstInEra.id);
    }
  }

  function handleAddQuestion(newQuestion: EraQuestion) {
    setQuestions((prev) => [newQuestion, ...prev]);
  }

  function handleAddAnswer(questionId: string, newAnswer: EraAnswer) {
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId ? { ...q, answers: [...q.answers, newAnswer] } : q
      )
    );
  }

  function handleAddModernReply(
    questionId: string,
    reply: { userReply: string; askerMood: string; reaction: string }
  ) {
    const entry = {
      id: `mr-${Date.now().toString(36)}`,
      ...reply,
      createdAt: new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };
    setQuestions((prev) =>
      prev.map((q) =>
        q.id === questionId
          ? { ...q, modernReplies: [...(q.modernReplies ?? []), entry] }
          : q
      )
    );
  }

  function handleToggleUpvote(answerId: string) {
    setUpvotedAnswerIds((prev) => {
      const next = new Set(prev);
      if (next.has(answerId)) next.delete(answerId);
      else next.add(answerId);
      return next;
    });
  }

  function handleToggleSaveQuestion(questionId: string) {
    setSavedQuestionIds((prev) => {
      const next = new Set(prev);
      if (next.has(questionId)) next.delete(questionId);
      else next.add(questionId);
      return next;
    });
  }

  function handleToggleSavePrism(prism: PrismResult) {
    setSavedPrisms((prev) => {
      const exists = prev.some((p) => p.id === prism.id);
      if (exists) {
        return prev.filter((p) => p.id !== prism.id);
      }
      return [prism, ...prev];
    });
  }

  function handleSendToPrism(questionTitle: string) {
    setPrismInputSeed(questionTitle);
    setActiveView('prism');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleEraCreated(era: EraProfile, question: EraQuestion) {
    setEras((prev) => [...prev, era]);
    setQuestions((prev) => [question, ...prev]);
    setSelectedEraId(era.id);
    setSelectedQuestionId(question.id);
    setActiveView('archive');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  const savedQuestionsList = questions.filter((q) => savedQuestionIds.has(q.id));
  const totalSavedCount = savedQuestionsList.length + savedPrisms.length;
  const isCurrentPrismSaved = savedPrisms.some((p) => p.id === currentPrism.id);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF9F5] text-[#1C1917]">
      {showOpeningCurtain && (
        <OpeningCurtain onComplete={() => setShowOpeningCurtain(false)} />
      )}

      <Header
        activeView={activeView}
        onNavigate={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        savedCount={totalSavedCount}
      />

      <main className="flex-1">
        {activeView === 'journey' && (
          <TimeJourneyView
            eras={eras}
            questions={questions}
            onOpenEraQuestion={(eraId, questionId) => {
              setSelectedEraId(eraId);
              setSelectedQuestionId(questionId);
              setActiveView('archive');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onSendToPrism={handleSendToPrism}
          />
        )}

        {activeView === 'archive' && (
          <EraArchiveView
            eras={eras}
            selectedEraId={selectedEraId}
            onSelectEra={handleSelectEra}
            questions={questions}
            selectedQuestionId={selectedQuestionId}
            onSelectQuestion={setSelectedQuestionId}
            onAddQuestion={handleAddQuestion}
            onAddAnswer={handleAddAnswer}
            onAddModernReply={handleAddModernReply}
            upvotedAnswerIds={upvotedAnswerIds}
            onToggleUpvote={handleToggleUpvote}
            savedQuestionIds={savedQuestionIds}
            onToggleSaveQuestion={handleToggleSaveQuestion}
            onSendToPrism={handleSendToPrism}
          />
        )}

        {activeView === 'prism' && (
          <PrismView
            initialInput={prismInputSeed}
            currentResult={currentPrism}
            onResultChange={setCurrentPrism}
            isSaved={isCurrentPrismSaved}
            onToggleSave={handleToggleSavePrism}
            onJumpToEra={(eraId) => {
              const target = eras.find((e) => e.id === eraId);
              if (target) {
                handleSelectEra(target.id);
                setActiveView('archive');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
          />
        )}

        {activeView === 'custom' && (
          <CustomEraView
            existingEraCount={eras.length}
            customEras={eras.filter((e) => e.isCustom)}
            onEraCreated={handleEraCreated}
            onOpenEra={(eraId) => {
              handleSelectEra(eraId);
              setActiveView('archive');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeView === 'saved' && (
          <SavedArchiveView
            eras={eras}
            savedQuestions={savedQuestionsList}
            savedPrisms={savedPrisms}
            onOpenQuestion={(eraId, questionId) => {
              setSelectedEraId(eraId);
              setSelectedQuestionId(questionId);
              setActiveView('archive');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRemoveSavedQuestion={handleToggleSaveQuestion}
            onOpenPrism={(prism) => {
              setCurrentPrism(prism);
              setPrismInputSeed(prism.modernQuestion);
              setActiveView('prism');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onRemoveSavedPrism={(prismId) =>
              setSavedPrisms((prev) => prev.filter((p) => p.id !== prismId))
            }
          />
        )}
      </main>

      {activeView !== 'journey' && (
      <footer className="border-t border-[#E4DDD2] bg-[#FBF9F5]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6B655D]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-serif text-sm font-semibold text-[#1C1917]">问纪</span>
            <span aria-hidden="true">·</span>
            <span>跨时代问答志</span>
            <span aria-hidden="true">·</span>
            <span>不同时代的人，如何向世界发问</span>
          </div>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => setActiveView('prism')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              时空折光镜
            </button>
            <button
              type="button"
              onClick={() => setActiveView('custom')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              自建时代
            </button>
            <button
              type="button"
              onClick={() => setActiveView('saved')}
              className="hover:text-[#1C1917] transition-colors cursor-pointer"
            >
              我的档案
            </button>
          </div>
        </div>
      </footer>
      )}
    </div>
  );
}
