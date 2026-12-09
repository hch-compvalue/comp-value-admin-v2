import { send } from '@/util/ClientUtil';

/**
 * 찜한 종목 API (로그인 회원 기준, 시장별)
 * - 실패 시 서버 메시지(예: 시장별 최대 100개)를 담은 Error 를 던진다 → 화면이 그대로 보여 줌
 * WatchStockDto: { id, symbol, market, companyName, addPrice, memo, createdAt }
 */
const WATCH_URL = '/dart/tranrecord/watch';

/** send 결과에서 response 를 꺼내고, 실패면 메시지와 함께 예외 */
function unwrap({ data, error }, fallbackMessage) {
    if (error != null || !data) throw new Error(error || fallbackMessage);
    return data.response;
}

/** 시장별 찜 목록 (최신순) */
export async function fetchWatchList(market) {
    const res = await send(`${WATCH_URL}?market=${market}`, null, 'GET');
    return unwrap(res, '찜한 종목을 불러오지 못했습니다.') || [];
}

/** 찜 추가 — 이미 찜한 종목이면 서버가 기존 항목을 돌려준다 */
export async function addWatch({ symbol, market, companyName, addPrice }) {
    const res = await send(WATCH_URL, { symbol, market, companyName, addPrice }, 'POST');
    return unwrap(res, '찜하지 못했습니다.');
}

/** 메모 저장 (빈 문자열 = 메모 지움) */
export async function updateWatchMemo(id, memo) {
    const res = await send(`${WATCH_URL}/memo`, { id, memo }, 'POST');
    return unwrap(res, '메모를 저장하지 못했습니다.');
}

/** 찜 해제 */
export async function removeWatch(id) {
    const res = await send(`${WATCH_URL}/del`, { id }, 'POST');
    unwrap(res, '찜을 해제하지 못했습니다.');
}
