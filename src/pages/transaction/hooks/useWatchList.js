import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import {
    WATCH_STATUS, subscribe, getMarketState, loadWatchList,
    addWatchItem, removeWatchItem, updateWatchItemMemo,
} from './watchStore';
import { toValidPrice } from '../utils/watchModel';

const normalize = (symbol) => String(symbol || '').toUpperCase();

/**
 * 시장별 찜한 종목 (공용 저장소 구독 — 여러 화면이 써도 조회는 시장당 한 번)
 * @param {string} market US/KR
 * @param {{enabled?: boolean, refresh?: boolean}} [opts] enabled=false 면 조회 안 함(닫힌 모달 등), refresh 면 처음 붙을 때 다시 조회
 */
export function useWatchList(market, { enabled = true, refresh = false } = {}) {
    const marketState = useSyncExternalStore(subscribe, () => getMarketState(market));

    useEffect(() => {
        if (enabled) loadWatchList(market, { force: refresh });
    }, [market, enabled, refresh]);

    const bySymbol = useMemo(
        () => new Map(marketState.items.map((x) => [normalize(x.symbol), x])),
        [marketState.items]
    );
    const findBySymbol = useCallback((symbol) => bySymbol.get(normalize(symbol)) || null, [bySymbol]);
    const isWatched = useCallback((symbol) => bySymbol.has(normalize(symbol)), [bySymbol]);

    /** 실패하면 서버 메시지를 담은 Error 를 던진다 */
    const add = useCallback(
        ({ symbol, companyName, addPrice }) => addWatchItem({ symbol: normalize(symbol), market, companyName: companyName || normalize(symbol), addPrice }),
        [market]
    );
    const remove = useCallback((id) => removeWatchItem(market, id), [market]);
    const updateMemo = useCallback((id, memo) => updateWatchItemMemo(market, id, memo), [market]);
    const reload = useCallback(() => loadWatchList(market, { force: true }), [market]);

    return {
        items: marketState.items,
        loading: marketState.status === WATCH_STATUS.LOADING,
        error: marketState.error,
        isWatched,
        findBySymbol,
        add,
        remove,
        updateMemo,
        reload,
    };
}

/**
 * ☆ 버튼용 — 찜 여부 토글 (진행 중인 종목은 중복 클릭 무시)
 * @param {(message: string) => void} onError 실패 메시지 표시 (예: 시장별 최대 개수)
 */
export function useWatchToggle(market, onError, { enabled = true } = {}) {
    const { isWatched, findBySymbol, add, remove } = useWatchList(market, { enabled });
    const [pendingSymbol, setPendingSymbol] = useState(null);

    const toggle = useCallback(async ({ symbol, companyName, price }) => {
        if (!symbol || pendingSymbol) return;
        setPendingSymbol(normalize(symbol));
        try {
            const existing = findBySymbol(symbol);
            if (existing) await remove(existing.id);
            else await add({ symbol, companyName, addPrice: toValidPrice(price) });
        } catch (e) {
            onError?.(e.message);
        } finally {
            setPendingSymbol(null);
        }
    }, [pendingSymbol, findBySymbol, add, remove, onError]);

    const isPending = useCallback((symbol) => pendingSymbol === normalize(symbol), [pendingSymbol]);

    return { isWatched, isPending, toggle };
}
