import { fetchWatchList, addWatch, updateWatchMemo, removeWatch } from '../services/WatchService';

/**
 * 찜한 종목 공용 저장소 (시장별) — 종목 발굴 행 ☆·종목 분석 모달 ☆·포트폴리오 찜 탭이 같은 목록을 본다
 * - 시장마다 한 번만 조회 (동시 요청은 하나로 합침), 추가·삭제·메모 결과를 바로 반영
 * - 다른 계정으로 바뀌면 비운다 (화면이 KeepAlive 로 남아 있어도 이전 계정 목록이 보이지 않게)
 */
const STATUS = Object.freeze({ IDLE: 'idle', LOADING: 'loading', READY: 'ready', ERROR: 'error' });
const EMPTY_MARKET = Object.freeze({ status: STATUS.IDLE, items: [], error: '' });

let state = {};
let owner = null;
const listeners = new Set();
const inflight = new Map();

const currentUser = () => {
    try {
        return localStorage.getItem('userName');
    } catch {
        return null;
    }
};

function emit() {
    listeners.forEach((l) => l());
}

/** 계정이 바뀌었으면 캐시를 비운다 */
function resetIfOwnerChanged() {
    const user = currentUser();
    if (user === owner) return;
    owner = user;
    state = {};
    inflight.clear();
}

function setMarket(market, patch) {
    state = { ...state, [market]: { ...getMarketState(market), ...patch } };
    emit();
}

function setItems(market, updater) {
    setMarket(market, { items: updater(getMarketState(market).items) });
}

export const WATCH_STATUS = STATUS;

export function subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
}

export function getMarketState(market) {
    return state[market] || EMPTY_MARKET;
}

/**
 * 목록 조회 — 이미 받았으면 생략 (force 면 다시)
 */
export function loadWatchList(market, { force = false } = {}) {
    resetIfOwnerChanged();
    if (!force && getMarketState(market).status === STATUS.READY) return Promise.resolve();
    if (inflight.has(market)) return inflight.get(market);
    setMarket(market, { status: STATUS.LOADING, error: '' });
    const p = fetchWatchList(market)
        .then((items) => setMarket(market, { status: STATUS.READY, items, error: '' }))
        .catch((e) => setMarket(market, { status: STATUS.ERROR, error: e.message }))
        .finally(() => inflight.delete(market));
    inflight.set(market, p);
    return p;
}

/** 찜 추가 → 맨 앞에 (서버가 기존 항목을 돌려준 중복이면 자리 유지) */
export async function addWatchItem(payload) {
    const item = await addWatch(payload);
    setItems(payload.market, (items) => (items.some((x) => x.id === item.id)
        ? items.map((x) => (x.id === item.id ? item : x))
        : [item, ...items]));
    return item;
}

export async function removeWatchItem(market, id) {
    await removeWatch(id);
    setItems(market, (items) => items.filter((x) => x.id !== id));
}

export async function updateWatchItemMemo(market, id, memo) {
    const item = await updateWatchMemo(id, memo);
    setItems(market, (items) => items.map((x) => (x.id === id ? { ...x, ...item } : x)));
    return item;
}
