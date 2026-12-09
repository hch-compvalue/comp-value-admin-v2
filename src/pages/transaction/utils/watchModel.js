import { MARKET } from '@/util/MarketUtil';
import { PICK_TOP_N } from '@/util/ValidationGuide';

/** 찜 메모 최대 길이 (백엔드 검증과 같은 값) */
export const WATCH_MEMO_MAX = 500;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const PERCENT = 100;
const DATE_ONLY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
// 미국 티커: 영문으로 시작, 영문·숫자·점·하이픈 (BRK.B, BF-B) / 국내: 6자리 종목코드 (신규 영문 혼합 코드 포함)
const US_SYMBOL_RE = /^[A-Z][A-Z0-9.-]{0,9}$/;
const KR_SYMBOL_RE = /^[0-9A-Z]{6}$/;

/** 순위 표시 종류 */
export const RANK_KIND = Object.freeze({ TOP: 'top', RANKED: 'ranked', OUTSIDE: 'outside', UNKNOWN: 'unknown' });

/**
 * 입력한 종목을 시장 형식에 맞게 정리
 * @returns {string|null} 형식이 다르면 null
 */
export function normalizeSymbol(input, market) {
    const s = String(input || '').trim().toUpperCase();
    const re = market === MARKET.KR ? KR_SYMBOL_RE : US_SYMBOL_RE;
    return re.test(s) ? s : null;
}

/** 가격으로 쓸 수 있는 값만 숫자로 (0·음수·빈값은 모름 = null) */
export function toValidPrice(v) {
    const n = Number(v);
    return v != null && v !== '' && Number.isFinite(n) && n > 0 ? n : null;
}

/** 찜할 때 가격 대비 현재가 변화율(%) — 둘 중 하나라도 모르면 null */
export function calcChangePct(addPrice, currentPrice) {
    const from = toValidPrice(addPrice);
    const to = toValidPrice(currentPrice);
    return from == null || to == null ? null : (to / from - 1) * PERCENT;
}

/** ISO 문자열 → Date ('YYYY-MM-DD'만 오면 UTC 가 아닌 로컬 자정으로) */
export function parseWatchDate(value) {
    if (!value) return null;
    const m = DATE_ONLY_RE.exec(String(value));
    const d = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
}

/** 찜한 날부터 오늘까지 지난 날 수 (달력 날짜 기준, 오늘 찜하면 0) */
export function elapsedDays(createdAt, today = new Date()) {
    const d = parseWatchDate(createdAt);
    if (!d) return null;
    const from = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const to = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    return Math.max(0, Math.round((to - from) / MS_PER_DAY));
}

/** 경과 문구: 오늘 / N일 전 */
export function elapsedLabel(days) {
    if (days == null) return '';
    return days === 0 ? '오늘' : `${days}일 전`;
}

/**
 * 종목 발굴 순위 표시 분류
 * @param {{ranks: Map<string, number>}|null} rankInfo 불러오는 중·실패면 null
 * @returns {{kind: string, label: string}}
 */
export function classifyRank(rankInfo, symbol) {
    if (!rankInfo) return { kind: RANK_KIND.UNKNOWN, label: '' };
    const rank = rankInfo.ranks.get(symbol);
    if (rank == null) return { kind: RANK_KIND.OUTSIDE, label: '후보 밖' };
    return { kind: rank <= PICK_TOP_N ? RANK_KIND.TOP : RANK_KIND.RANKED, label: `${rank}위` };
}
