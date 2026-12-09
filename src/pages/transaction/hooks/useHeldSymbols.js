import { useEffect, useState } from 'react';
import { fetchTransactions } from '../services/TransactionService';

/**
 * 지금 보유 중인 종목 (찜 탭 '보유 중' 배지용, 시장별)
 * - 보유종목 탭과 같은 거래기록 조회를 한 번 더 부른다 (탭끼리 상태를 나누지 않으므로)
 * @returns {Set<string>|null} 불러오는 중·실패면 null (배지 숨김)
 */
export function useHeldSymbols(market) {
    const [held, setHeld] = useState(null);

    useEffect(() => {
        let cancelled = false;
        setHeld(null);
        fetchTransactions()
            .then((list) => {
                if (cancelled || !Array.isArray(list)) return;
                const mine = list.filter((r) => (r.market || 'US') === market);
                setHeld(new Set(mine.map((r) => String(r.symbol || '').toUpperCase())));
            })
            .catch((e) => console.error('[useHeldSymbols]', e.message));   // 배지만 안 보임
        return () => { cancelled = true; };
    }, [market]);

    return held;
}
