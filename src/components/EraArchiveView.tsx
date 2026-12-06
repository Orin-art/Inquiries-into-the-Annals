import { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Loader2,
  MessageSquarePlus,
  Plus,
  Send,
  ThumbsUp,
  X,
} from 'lucide-react';
import type { EraAnswer, EraProfile, EraQuestion } from '../types';
import {
  buildQuestionFromGenerated,
  generateEraQuestion,
  inviteContemporaryAnswer,
  sendModernReply,
} from '../services/api';
import { EraImage } from './EraImage';

interface EraArchiveViewProps {
  eras: EraProfile[];
  selectedEraId: string;
  onSelectEra: (eraId: string) => void;
  questions: EraQuestion[];
  selectedQuestionId: string;
  onSelectQuestion: (questionId: string) => void;
  onAddQuestion: (question: EraQuestion) => void;
  onAddAnswer: (questionId: string, answer: EraAnswer) => void;
  onAddModernReply: (
    questionId: string,
    reply: { userReply: string; askerMood: string; reaction: string }
  ) => void;
  upvotedAnswerIds: Set<string>;
  onToggleUpvote: (answerId: string) => void;
  savedQuestionIds: Set<string>;
  onToggleSaveQuestion: (questionId: string) => void;
  onSendToPrism: (questionTitle: string) => void;
}

type InteractionPanel = 'none' | 'invite' | 'reply' | 'notes';

export function EraArchiveView({
  eras,
  selectedEraId,
  onSelectEra,
  questions,
  selectedQuestionId,
  onSelectQuestion,
  onAddQuestion,
  onAddAnswer,
  onAddModernReply,
  upvotedAnswerIds,
  onToggleUpvote,
  savedQuestionIds,
  onToggleSaveQuestion,
  onSendToPrism,
}: EraArchiveViewProps) {
  const currentEra = eras.find((e) => e.id === selectedEraId) ?? eras[0];
  const isContemporaryEra = currentEra.id === 'ai-era-2026';
  const eraQuestions = questions.filter((q) => q.eraId === currentEra.id);
  const activeQuestion =
    eraQuestions.find((q) => q.id === selectedQuestionId) ?? eraQuestions[0] ?? null;

  // Summon new question drawer
  const [showSummoner, setShowSummoner] = useState(false);
  const [personaInput, setPersonaInput] = useState('');
  const [topicInput, setTopicInput] = useState('');
  const [summoning, setSummoning] = useState(false);
  const [summonError, setSummonError] = useState<string | null>(null);

  // Progressive disclosure panel below answers (only one open at a time)
  const [openPanel, setOpenPanel] = useState<InteractionPanel>('none');

  // Invite another contemporary answer
  const [invitePersona, setInvitePersona] = useState('');
  const [inviting, setInviting] = useState(false);
  const [inviteError, setInviteError] = useState<string | null>(null);

  // Modern visitor reply
  const [replyText, setReplyText] = useState('');
  const [replying, setReplying] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);

  async function handleSummonQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (summoning) return;
    setSummoning(true);
    setSummonError(null);
    try {
      const payload = await generateEraQuestion({
        eraName: currentEra.name,
        eraYear: currentEra.yearLabel,
        eraSummary: currentEra.zeitgeistSummary,
        personaRole: personaInput.trim() || undefined,
        topicHint: topicInput.trim() || undefined,
      });
      const newQ = buildQuestionFromGenerated(currentEra.id, currentEra.yearLabel, payload);
      onAddQuestion(newQ);
      onSelectQuestion(newQ.id);
      setPersonaInput('');
      setTopicInput('');
      setShowSummoner(false);
    } catch (err) {
      setSummonError(err instanceof Error ? err.message : '生成新问题失败，请稍后重试。');
    } finally {
      setSummoning(false);
    }
  }

  async function handleInviteAnswer(e: React.FormEvent) {
    e.preventDefault();
    if (!activeQuestion || inviting) return;
    setInviting(true);
    setInviteError(null);
    try {
      const res = await inviteContemporaryAnswer({
        eraName: currentEra.name,
        eraYear: currentEra.yearLabel,
        questionTitle: activeQuestion.title,
        questionContext: activeQuestion.context,
        existingAuthors: activeQuestion.answers.map((a) => `${a.authorName}（${a.authorIdentity}）`),
        desiredPersona: invitePersona.trim() || undefined,
      });
      const newAnswer: EraAnswer = {
        id: `a-inv-${Date.now().toString(36)}`,
        authorName: res.authorName,
        authorIdentity: res.authorIdentity,
        stance: res.stance,
        content: res.content,
        upvotes: Math.max(18, Number(res.upvotes) || 146),
        isAiGenerated: true,
      };
      onAddAnswer(activeQuestion.id, newAnswer);
      setInvitePersona('');
      setOpenPanel('none');
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : '邀请新答主失败，请重试。');
    } finally {
      setInviting(false);
    }
  }

  async function handleSendModernReply(e: React.FormEvent) {
    e.preventDefault();
    if (!activeQuestion || !replyText.trim() || replying) return;
    setReplying(true);
    setReplyError(null);
    try {
      const res = await sendModernReply({
        eraId: currentEra.id,
        eraName: currentEra.name,
        eraYear: currentEra.yearLabel,
        questionTitle: activeQuestion.title,
        askerName: activeQuestion.askerName,
        askerIdentity: activeQuestion.askerIdentity,
        userReply: replyText.trim(),
      });
      onAddModernReply(activeQuestion.id, {
        userReply: replyText.trim(),
        askerMood: res.askerMood,
        reaction: res.reaction,
      });
      setReplyText('');
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : '跨时空回信发送失败，请重试。');
    } finally {
      setReplying(false);
    }
  }

  function togglePanel(panel: InteractionPanel) {
    setOpenPanel((prev) => (prev === panel ? 'none' : panel));
  }

  return (
    <div className="max-w-[1140px] mx-auto px-4 sm:px-8 pb-24">
      {/* 1. Minimal Single-Line Era Timeline */}
      <nav
        aria-label="时代编年切换"
        className="flex items-center gap-6 overflow-x-auto border-b border-[#E4DDD2] py-4"
      >
        {eras.map((era) => {
          const isSelected = era.id === currentEra.id;
          return (
            <button
              key={era.id}
              type="button"
              onClick={() => {
                onSelectEra(era.id);
                setOpenPanel('none');
                setSummonError(null);
                setInviteError(null);
                setReplyError(null);
              }}
              className={`relative pb-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer text-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] ${
                isSelected
                  ? 'text-[#1C1917] font-semibold'
                  : 'text-[#8A8178] hover:text-[#1C1917]'
              }`}
            >
              <span className="font-mono text-xs mr-1.5 tabular-nums opacity-75">
                {era.yearLabel}
              </span>
              <span className="font-serif text-[15px]">{era.name}</span>
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#1C1917]"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* 2. Restrained Era Theme Header — Clear Single Focal Theme */}
      <section className="py-8 lg:py-10 border-b border-[#E4DDD2]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs tracking-wider text-[#78350F] tabular-nums">
              {currentEra.yearLabel}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-[#1C1917] leading-[1.22] mt-2">
              {currentEra.name}：{currentEra.subtitle}
            </h1>
            <p className="text-[15px] text-[#57534E] leading-[1.8] mt-3.5 max-w-[54ch]">
              {currentEra.zeitgeistSummary}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={() => setShowSummoner((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>在该时代生成新问题</span>
              </button>
              {activeQuestion && (
                <button
                  type="button"
                  onClick={() => onSendToPrism(activeQuestion.title)}
                  className="inline-flex items-center gap-1 text-sm text-[#57534E] hover:text-[#1E3A8A] transition-colors whitespace-nowrap cursor-pointer"
                >
                  <span>用时空折光镜对比当前问题</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-5">
            <EraImage
              src={currentEra.imageUrl}
              alt={`${currentEra.yearLabel} ${currentEra.name}`}
              yearLabel={currentEra.yearLabel}
              eraName={currentEra.name}
            />
          </div>
        </div>

        {/* Collapsible AI Question Summoner */}
        {showSummoner && (
          <form
            onSubmit={handleSummonQuestion}
            className="mt-8 p-6 bg-[#F3EFE8] border border-[#DFD7C8]"
          >
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#DFD7C8]">
              <h2 className="font-serif text-base font-semibold text-[#1C1917]">
                设定一位 {currentEra.name} 的提问者
              </h2>
              <button
                type="button"
                onClick={() => setShowSummoner(false)}
                aria-label="关闭生成器"
                className="text-[#6B655D] hover:text-[#1C1917] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label
                  htmlFor="summon-persona"
                  className="block text-xs font-medium text-[#1C1917] mb-1.5"
                >
                  提问者身份（选填）
                </label>
                <input
                  id="summon-persona"
                  type="text"
                  value={personaInput}
                  onChange={(e) => setPersonaInput(e.target.value)}
                  placeholder={`例如：${currentEra.suggestedPersonas[0] ?? '当地普通人'}`}
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6CEBE] text-[#1C1917] placeholder:text-[#9A9186] focus:outline-none focus:border-[#1E3A8A]"
                />
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-[#6B655D]">
                  {currentEra.suggestedPersonas.slice(0, 3).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPersonaInput(p)}
                      className="underline decoration-[#D6CEBE] underline-offset-4 hover:text-[#1E3A8A] cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="summon-topic"
                  className="block text-xs font-medium text-[#1C1917] mb-1.5"
                >
                  想聊的话题（选填）
                </label>
                <input
                  id="summon-topic"
                  type="text"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  placeholder="例如：生计、婚恋、新技术冲击…"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-[#D6CEBE] text-[#1C1917] placeholder:text-[#9A9186] focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            {summonError && (
              <p role="alert" className="mt-3 text-xs text-[#991B1B]">
                {summonError}
              </p>
            )}

            <div className="flex justify-end mt-5">
              <button
                type="submit"
                disabled={summoning}
                className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1C1917] hover:bg-[#1E3A8A] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {summoning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>正在生成…</span>
                  </>
                ) : (
                  <span>生成问题与回答</span>
                )}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* 3. Focused Master-Detail Reading Stage (Left Quiet Index + Right Dominant Article) */}
      <section className="pt-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left Quiet Question List (30%) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="flex items-baseline justify-between mb-3">
            <h2 className="text-xs font-medium tracking-wider text-[#6B655D]">
              时代之问
            </h2>
            <span className="font-mono text-xs text-[#8A8178] tabular-nums">
              {eraQuestions.length} 篇
            </span>
          </div>

          <div className="border-t border-[#E4DDD2]">
            {eraQuestions.map((q) => {
              const isSelected = activeQuestion?.id === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    onSelectQuestion(q.id);
                    setOpenPanel('none');
                  }}
                  className={`w-full text-left py-4 px-3.5 border-b border-[#E4DDD2] transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#1C1917]'
                      : 'bg-transparent text-[#57534E] hover:bg-[#F3EFE8]/60 hover:text-[#1C1917]'
                  }`}
                >
                  <p
                    className={`font-serif text-[15px] leading-relaxed ${
                      isSelected ? 'font-semibold text-[#1C1917]' : 'font-normal'
                    }`}
                  >
                    {q.title}
                  </p>
                  <p className="text-xs text-[#8A8178] mt-1.5 truncate">
                    {q.askerIdentity}
                  </p>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Dominant Reading Canvas (70%) */}
        <div className="lg:col-span-8">
          {activeQuestion ? (
            <article className="bg-white border border-[#E4DDD2] p-6 sm:p-10">
              {/* Single clean theme line — zero label stacking */}
              <header className="pb-7 border-b border-[#E4DDD2]">
                <div className="flex items-center justify-between gap-4 text-xs text-[#78350F]">
                  <span>{activeQuestion.topic}</span>
                  <button
                    type="button"
                    onClick={() => onToggleSaveQuestion(activeQuestion.id)}
                    className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      savedQuestionIds.has(activeQuestion.id)
                        ? 'text-[#1E3A8A] font-medium'
                        : 'text-[#8A8178] hover:text-[#1C1917]'
                    }`}
                  >
                    <Bookmark
                      className={`w-3.5 h-3.5 ${
                        savedQuestionIds.has(activeQuestion.id) ? 'fill-current' : ''
                      }`}
                    />
                    <span>{savedQuestionIds.has(activeQuestion.id) ? '已收藏' : '收藏'}</span>
                  </button>
                </div>

                <h2 className="font-serif text-2xl sm:text-[28px] font-bold text-[#1C1917] leading-[1.38] mt-3">
                  {activeQuestion.title}
                </h2>

                <p className="text-xs text-[#6B655D] mt-3">
                  提问者：{activeQuestion.askerName} · {activeQuestion.askerIdentity}
                </p>

                <p className="mt-5 text-[15px] text-[#292524] leading-[1.85] max-w-[66ch]">
                  {activeQuestion.context}
                </p>
              </header>

              {/* Calm Answers Reading Flow */}
              <div className="pt-8">
                <h3 className="text-xs font-medium tracking-wider text-[#6B655D] mb-6 tabular-nums">
                  {activeQuestion.answers.length} 条同时代回答
                </h3>

                <div className="divide-y divide-[#E4DDD2]">
                  {activeQuestion.answers.map((ans) => {
                    const isUpvoted = upvotedAnswerIds.has(ans.id);
                    const displayUpvotes = ans.upvotes + (isUpvoted ? 1 : 0);
                    return (
                      <div key={ans.id} className="py-7 first:pt-0">
                        <div className="text-sm mb-3">
                          <span className="font-semibold text-[#1C1917]">{ans.authorName}</span>
                          <span className="text-[#8A8178] mx-2" aria-hidden="true">
                            ·
                          </span>
                          <span className="text-xs text-[#6B655D]">{ans.authorIdentity}</span>
                        </div>

                        <div className="space-y-4 text-[15px] text-[#292524] leading-[1.85] max-w-[66ch]">
                          {ans.content.split(/\n+/).map((para, idx) => (
                            <p key={idx}>{para}</p>
                          ))}
                        </div>

                        <div className="mt-5">
                          <button
                            type="button"
                            onClick={() => onToggleUpvote(ans.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border transition-colors cursor-pointer tabular-nums ${
                              isUpvoted
                                ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                                : 'bg-transparent text-[#57534E] border-[#E4DDD2] hover:border-[#1C1917] hover:text-[#1C1917]'
                            }`}
                          >
                            <ThumbsUp className="w-3.5 h-3.5" />
                            <span>赞同 {displayUpvotes.toLocaleString('zh-CN')}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Existing Cross-Time Letters (shown cleanly if user has sent any) */}
                {activeQuestion.modernReplies && activeQuestion.modernReplies.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-[#E4DDD2] space-y-4">
                    <h4 className="text-xs font-medium tracking-wider text-[#1E3A8A]">
                      {isContemporaryEra ? '你的当代回应与提问者反馈' : '你寄出的跨时空回信'}
                    </h4>
                    {activeQuestion.modernReplies.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-5 bg-[#FBF9F5] border border-[#E4DDD2] space-y-3"
                      >
                        <p className="text-sm text-[#1C1917] leading-relaxed">
                          <span className="text-xs text-[#8A8178] mr-2">
                            {isContemporaryEra ? '你的回应：' : '2026 来信：'}
                          </span>
                          {entry.userReply}
                        </p>
                        <div className="pt-3 border-t border-[#E4DDD2]">
                          <p className="text-xs text-[#6B655D] mb-1">
                            {activeQuestion.askerName}（{entry.askerMood}）
                          </p>
                          <p className="font-serif text-[15px] text-[#292524] leading-[1.8]">
                            “{entry.reaction}”
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Progressive Disclosure Action Bar (keeps article spotless until user wants to interact) */}
                <div className="mt-8 pt-6 border-t border-[#E4DDD2]">
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => togglePanel('invite')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        openPanel === 'invite'
                          ? 'bg-[#1C1917] text-white border-[#1C1917]'
                          : 'bg-[#FBF9F5] text-[#1C1917] border-[#D6CEBE] hover:border-[#1C1917]'
                      }`}
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      <span>邀请同时代人来答</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePanel('reply')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        openPanel === 'reply'
                          ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                          : 'bg-[#FBF9F5] text-[#1C1917] border-[#D6CEBE] hover:border-[#1E3A8A]'
                      }`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isContemporaryEra ? '写下你的当代回应' : '写一封 2026 回信'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => togglePanel('notes')}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                        openPanel === 'notes'
                          ? 'bg-[#F3EFE8] text-[#1C1917] border-[#1C1917]'
                          : 'bg-transparent text-[#57534E] border-transparent hover:text-[#1C1917]'
                      }`}
                    >
                      <span>历史按语与知乎深读</span>
                    </button>
                  </div>

                  {/* Drawer 1: Invite Another Contemporary */}
                  {openPanel === 'invite' && (
                    <form
                      onSubmit={handleInviteAnswer}
                      className="mt-4 p-5 bg-[#FBF9F5] border border-[#E4DDD2]"
                    >
                      <p className="text-xs text-[#57534E] mb-3">
                        指定一位不同立场的 {currentEra.name} 居民（或留空由 AI 自动挑选新视角）：
                      </p>
                      <div className="flex flex-col sm:flex-row gap-3">
                        <input
                          type="text"
                          value={invitePersona}
                          onChange={(e) => setInvitePersona(e.target.value)}
                          placeholder="例如：地方官吏、持反对意见的同行…"
                          className="flex-1 px-3.5 py-2 text-sm bg-white border border-[#D6CEBE] text-[#1C1917] placeholder:text-[#9A9186] focus:outline-none focus:border-[#1E3A8A]"
                        />
                        <button
                          type="submit"
                          disabled={inviting}
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1C1917] hover:bg-[#1E3A8A] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {inviting ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>正在邀请…</span>
                            </>
                          ) : (
                            <span>生成回答</span>
                          )}
                        </button>
                      </div>
                      {inviteError && (
                        <p role="alert" className="mt-2.5 text-xs text-[#991B1B]">
                          {inviteError}
                        </p>
                      )}
                    </form>
                  )}

                  {/* Drawer 2: Modern 2026 Reply */}
                  {openPanel === 'reply' && (
                    <form
                      onSubmit={handleSendModernReply}
                      className="mt-4 p-5 bg-[#FBF9F5] border border-[#E4DDD2]"
                    >
                      <p className="text-xs text-[#57534E] mb-3">
                        {isContemporaryEra
                          ? `以同代读者的身份回应「${activeQuestion.askerName}」，看看处于 2026 的 ta 会如何接话：`
                          : `以 2026 年现代人的身份给「${activeQuestion.askerName}」写几句话，看看处于 ${currentEra.yearLabel} 的 ta 会如何回应：`}
                      </p>
                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={
                          isContemporaryEra
                            ? '写下你的切身经验、不同看法或建议…'
                            : '写下你的劝慰、剧透或现代观点…'
                        }
                        className="w-full p-3 text-sm bg-white border border-[#D6CEBE] text-[#1C1917] placeholder:text-[#9A9186] focus:outline-none focus:border-[#1E3A8A] resize-y"
                      />
                      {replyError && (
                        <p role="alert" className="mt-2 text-xs text-[#991B1B]">
                          {replyError}
                        </p>
                      )}
                      <div className="flex justify-end mt-3">
                        <button
                          type="submit"
                          disabled={replying || !replyText.trim()}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {replying ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>发送中…</span>
                            </>
                          ) : (
                            <span>发送回信</span>
                          )}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Drawer 3: Curatorial Context & Zhihu Deep Reading */}
                  {openPanel === 'notes' && (
                    <div className="mt-4 p-5 bg-[#FBF9F5] border border-[#E4DDD2] space-y-4">
                      <div>
                        <p className="text-xs font-medium text-[#78350F] mb-1">策展按语</p>
                        <p className="font-serif text-sm text-[#1C1917] leading-[1.8]">
                          {activeQuestion.curatorialNote}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-[#E4DDD2] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                        <span className="text-[#6B655D]">
                          核心背景：{currentEra.coreTension}
                        </span>
                        <a
                          href={`https://www.zhihu.com/search?type=content&q=${encodeURIComponent(
                            `${currentEra.name} ${activeQuestion.topic}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#1E3A8A] hover:underline whitespace-nowrap shrink-0"
                        >
                          <span>在知乎延伸阅读</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </article>
          ) : (
            <div className="p-10 bg-white border border-[#E4DDD2] text-center text-sm text-[#57534E]">
              当前时代暂无问题，请点击上方按钮生成第一篇问答。
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
