export type JourneyEffectKind = 'beam' | 'steam' | 'compass' | 'lantern' | 'sunbeam';

export interface JourneyEraConfig {
  eraId: string;
  orderIndex: number;
  shortYear: string;
  islandTitle: string;
  islandSubtitle: string;
  accentColor: string;
  vehicleLabel: string;
  trackLabel: string;
  effectKind: JourneyEffectKind;
  atmosphereHint: string;
}

/**
 * Reverse-chronological 5-era scroll journey:
 * Today (2026 AI Era · Car) -> 1851 London (Steam Train) -> 1500 Florence (Caravel Ship)
 * -> 1082 Northern Song (Bianhe Canal Boat) -> BC 430 Athens (Classical Chariot)
 */
export const JOURNEY_ERAS: JourneyEraConfig[] = [
  {
    eraId: 'ai-era-2026',
    orderIndex: 0,
    shortYear: '2026',
    islandTitle: 'AI 时代',
    islandSubtitle: 'ALG · 2026',
    accentColor: '#32589B',
    vehicleLabel: '当代汽车 · 城市环路',
    trackLabel: '现代柏油公路',
    effectKind: 'beam',
    atmosphereHint: '车灯投射当代追问',
  },
  {
    eraId: 'london-1851',
    orderIndex: 1,
    shortYear: '1851',
    islandTitle: '伦敦雾都',
    islandSubtitle: 'STEAM · 1851',
    accentColor: '#4A6B74',
    vehicleLabel: '蒸汽机车 · 铁轨枕木',
    trackLabel: '维多利亚铁路',
    effectKind: 'steam',
    atmosphereHint: '蒸汽雾霭中浮现工业时代之问',
  },
  {
    eraId: 'florence-1500',
    orderIndex: 2,
    shortYear: '1500',
    islandTitle: '佛罗伦萨',
    islandSubtitle: 'VOYAGE · 1500',
    accentColor: '#AC5246',
    vehicleLabel: '远洋帆船 · 航海罗盘',
    trackLabel: '文艺复兴航道',
    effectKind: 'compass',
    atmosphereHint: '海图罗盘折出新世界之问',
  },
  {
    eraId: 'northern-song',
    orderIndex: 3,
    shortYear: '1082',
    islandTitle: '北宋汴京',
    islandSubtitle: 'SONG · 1082',
    accentColor: '#457668',
    vehicleLabel: '汴河灯舫 · 乌篷漕船',
    trackLabel: '汴河青石水道',
    effectKind: 'lantern',
    atmosphereHint: '船头灯火照亮市井问答',
  },
  {
    eraId: 'athens-bc430',
    orderIndex: 4,
    shortYear: 'BC 430',
    islandTitle: '雅典广场',
    islandSubtitle: 'AGORA · BC430',
    accentColor: '#A16D36',
    vehicleLabel: '青铜双轮车 · 石阶广场',
    trackLabel: '阿哥拉大理石道',
    effectKind: 'sunbeam',
    atmosphereHint: '爱琴海暮光照见最早公共辩论',
  },
];
