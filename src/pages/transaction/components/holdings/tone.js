/** 손익 방향 색 — 국내 관행(상승 빨강 / 하락 파랑), 적록색약도 구분 가능한 조합 (보유종목·찜한 종목 공용) */
const TONE = {
    up: { text: 'text-rose-600 dark:text-rose-400', pill: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300' },
    down: { text: 'text-blue-600 dark:text-blue-400', pill: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300' },
    flat: { text: 'text-slate-500 dark:text-slate-400', pill: 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-300' },
};
export const toneOf = (v) => (v > 0 ? TONE.up : v < 0 ? TONE.down : TONE.flat);

export const PCT_DIGITS = 2;
export const fmtSignedPct = (v) => `${v > 0 ? '+' : ''}${v.toFixed(PCT_DIGITS)}%`;
