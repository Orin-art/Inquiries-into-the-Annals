import { useState } from 'react';
import { ArrowRight, Loader2 } from 'lucide-react';
import type { EraProfile, EraQuestion } from '../types';
import { buildCustomEraProfile, createCustomEra } from '../services/api';

interface CustomEraViewProps {
  existingEraCount: number;
  customEras: EraProfile[];
  onEraCreated: (era: EraProfile, question: EraQuestion) => void;
  onOpenEra: (eraId: string) => void;
}

const PRESET_PROMPTS = [
  {
    year: '公元 1984 年秋',
    location: '深圳蛇口工业区',
    persona: '刚办完停薪留职的东北国企工程师',
  },
  {
    year: '公元 742 年（天宝元年）',
    location: '大唐长安西市',
    persona: '经营胡商香料与琉璃器的年轻女掌柜',
  },
  {
    year: '公元 1924 年',
    location: '民国上海',
    persona: '刚从乡下来沪念女中、面临新旧婚恋抉择的青年学生',
  },
  {
    year: '公元 2190 年',
    location: '木卫二冰下深海前哨站',
    persona: '负责维护生态穹顶水培农场的值班员',
  },
];

export function CustomEraView({
  existingEraCount,
  customEras,
  onEraCreated,
  onOpenEra,
}: CustomEraViewProps) {
  const [yearOrTime, setYearOrTime] = useState('');
  const [locationOrWorld, setLocationOrWorld] = useState('');
  const [personaHint, setPersonaHint] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!yearOrTime.trim() || !locationOrWorld.trim() || creating) return;
    setCreating(true);
    setError(null);
    try {
      const response = await createCustomEra({
        yearOrTime: yearOrTime.trim(),
        locationOrWorld: locationOrWorld.trim(),
        personaHint: personaHint.trim() || undefined,
      });
      const { era, question } = buildCustomEraProfile(existingEraCount + 1, response);
      onEraCreated(era, question);
      setYearOrTime('');
      setLocationOrWorld('');
      setPersonaHint('');
    } catch (err) {
      setError(err instanceof Error ? err.message : '建立自定义时代失败，请稍后重试。');
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-8 py-10 lg:py-14 pb-20">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
        {/* Left Creation Form */}
        <section className="lg:col-span-7">
          <p className="font-mono text-xs tracking-widest text-[#78350F]">
            自建时代工坊 · CUSTOM ERA WORKSHOP
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1C1917] leading-[1.2] mt-3">
            打开历史或想象中的任意一页，建立你的专属问答切片
          </h1>
          <p className="text-[15px] text-[#57534E] leading-[1.8] mt-4 max-w-[60ch]">
            不止于馆藏的五个坐标。你可以输入任何时间与地点——无论是 1984 年的深圳蛇口、天宝年间的长安西市，还是百年后的深海殖民站。生成后会自动加入顶部编年轴，支持继续生成问题与跨时空回信。
          </p>

          <form
            onSubmit={handleSubmit}
            className="mt-8 bg-white border border-[#E4DDD2] p-6 sm:p-8 space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="custom-year"
                  className="block text-xs font-medium text-[#1C1917] mb-2"
                >
                  时间坐标（必填）
                </label>
                <input
                  id="custom-year"
                  type="text"
                  required
                  value={yearOrTime}
                  onChange={(e) => setYearOrTime(e.target.value)}
                  placeholder="例如：公元 1984 年秋"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] text-[#1C1917] placeholder:text-[#9A9186] focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>

              <div>
                <label
                  htmlFor="custom-location"
                  className="block text-xs font-medium text-[#1C1917] mb-2"
                >
                  地点或世界设定（必填）
                </label>
                <input
                  id="custom-location"
                  type="text"
                  required
                  value={locationOrWorld}
                  onChange={(e) => setLocationOrWorld(e.target.value)}
                  placeholder="例如：深圳蛇口工业区"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] text-[#1C1917] placeholder:text-[#9A9186] focus:outline-none focus:border-[#1E3A8A]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-persona"
                className="block text-xs font-medium text-[#1C1917] mb-2"
              >
                首发提问者线索（选填）
              </label>
              <input
                id="custom-persona"
                type="text"
                value={personaHint}
                onChange={(e) => setPersonaHint(e.target.value)}
                placeholder="例如：刚办完停薪留职的东北国企工程师"
                className="w-full px-3.5 py-2.5 text-sm bg-[#FBF9F5] border border-[#D6CEBE] text-[#1C1917] placeholder:text-[#9A9186] focus:outline-none focus:border-[#1E3A8A]"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-sm text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] px-4 py-2.5"
              >
                {error}
              </p>
            )}

            <div className="pt-2 flex items-center justify-between gap-4">
              <span className="text-xs text-[#8A8178]">
                建档完成后将自动跳转至该时代的问答阅览页
              </span>
              <button
                type="submit"
                disabled={creating || !yearOrTime.trim() || !locationOrWorld.trim()}
                className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] hover:bg-[#172D6B] disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {creating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>正在构建时代切片…</span>
                  </>
                ) : (
                  <span>生成并进入该时代</span>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Right Inspiration & Already Created Custom Eras */}
        <aside className="lg:col-span-5 space-y-8">
          <div className="pb-8 border-b border-[#E4DDD2]">
            <h2 className="text-xs font-medium tracking-widest text-[#6B655D] mb-4">
              灵感样本 · 一键填入
            </h2>
            <div className="divide-y divide-[#E4DDD2] border-t border-b border-[#E4DDD2]">
              {PRESET_PROMPTS.map((preset) => (
                <button
                  key={`${preset.year}-${preset.location}`}
                  type="button"
                  onClick={() => {
                    setYearOrTime(preset.year);
                    setLocationOrWorld(preset.location);
                    setPersonaHint(preset.persona);
                  }}
                  className="w-full text-left py-4 hover:bg-[#F3EFE8]/70 px-2 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-xs text-[#78350F]">
                    <span className="font-mono">{preset.year}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#1C1917]">{preset.location}</span>
                  </div>
                  <p className="text-sm text-[#57534E] mt-1">{preset.persona}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-xs font-medium tracking-widest text-[#6B655D] mb-4">
              已建档的自建时代（{customEras.length}）
            </h2>
            {customEras.length === 0 ? (
              <p className="text-sm text-[#8A8178] leading-relaxed">
                尚未创建自定义时代切片。在左侧输入任意历史或未来坐标，即可开启新的编年分卷。
              </p>
            ) : (
              <div className="space-y-3">
                {customEras.map((era) => (
                  <div
                    key={era.id}
                    className="p-4 bg-white border border-[#E4DDD2] flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs text-[#78350F] tabular-nums">
                        {era.indexLabel} / {era.yearLabel}
                      </div>
                      <div className="font-serif text-base font-semibold text-[#1C1917] truncate mt-0.5">
                        {era.name}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenEra(era.id)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#1E3A8A] hover:text-[#172D6B] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>阅览</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
