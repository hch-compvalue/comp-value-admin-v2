import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCurrentPricesBySymbols } from '../services/TransactionService';
import { toValidPrice } from '../utils/watchModel';

/** 가격 응답 → symbol → 현재가 (0·빈값은 모름이라 뺌) */
function toPriceMap(list) {
    return new Map((list || [])
        .map((p) => [String(p.symbol || '').toUpperCase(), toValidPrice(p.currentPrice)])
        .filter(([sym, price]) => sym && price != null));
}

/** 가격 응답 → 저장 종가로 대체된 심볼 (국내 live=false) */
function toStaleSet(list) {
    return new Set((list || []).filter((p) => p.live === false).map((p) => String(p.symbol || '').toUpperCase()));
}

/**
 * 찜한 종목 현재가 (기존 현재가 API — 미국 FMP / 국내 KIS)
 * - 목록에 새로 생긴 종목만 추가 조회, refresh 는 전부 다시
 * @param {string[]} symbols 대문자 심볼
 * @returns {{prices: Map<string, number>, staleSymbols: Set<string>, refreshing: boolean, refresh: () => Promise<void>}}
 */
export function useWatchPrices(symbols, market) {
    const [prices, setPrices] = useState(() => new Map());
    const [staleSymbols, setStaleSymbols] = useState(() => new Set());
    const [refreshing, setRefreshing] = useState(false);
    const requested = useRef(new Set());   // 이미 물어본 심볼 (가격 없는 종목 반복 조회 방지)
    const marketRef = useRef(market);

    const fetchInto = useCallback(async (targets) => {
        if (targets.length === 0) return;
        targets.forEach((s) => requested.current.add(s));
        const forMarket = market;
        const list = await fetchCurrentPricesBySymbols(targets, forMarket);
        if (marketRef.current !== forMarket) return;   // 시장 전환 뒤 늦게 온 응답 무시
        const stale = toStaleSet(list);
        setPrices((prev) => new Map([...prev, ...toPriceMap(list)]));
        // 이번에 물어본 심볼은 새 결과로 덮어씀 (갱신 성공하면 표시가 사라짐)
        setStaleSymbols((prev) => new Set([...[...prev].filter((s) => !targets.includes(s)), ...stale]));
    }, [market]);

    // 시장이 바뀌면 비움
    useEffect(() => {
        marketRef.current = market;
        requested.current = new Set();
        setPrices(new Map());
        setStaleSymbols(new Set());
    }, [market]);

    const symbolsKey = symbols.join(',');
    useEffect(() => {
        fetchInto(symbols.filter((s) => !requested.current.has(s)));
        // symbols 배열은 매 렌더 새로 만들어지므로 내용(symbolsKey)으로만 감지
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [symbolsKey, fetchInto]);

    const refresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await fetchInto(symbols);
        } finally {
            setRefreshing(false);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [symbolsKey, fetchInto]);

    return { prices, staleSymbols, refreshing, refresh };
}
