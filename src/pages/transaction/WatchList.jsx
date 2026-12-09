import { useMemo, useRef, useState } from 'react';
import Button from '@/component/common/button/Button';
import PageTitle from '@/component/common/display/PageTitle';
import AlertModal from '@/component/layouts/common/popup/AlertModal';
import CompanyValueResultModal from '@/pages/trade/popup/CompanyValueResultModal';
import { fetchCompValue } from '@/util/StockApi';
import { useMarket } from '@/context/MarketContext';
import { MARKET } from '@/util/MarketUtil';
import { useWatchList } from './hooks/useWatchList';
import { useWatchPrices } from './hooks/useWatchPrices';
import { useHeldSymbols } from './hooks/useHeldSymbols';
import { usePickRanks } from './hooks/usePickRanks';
import { fetchCurrentPricesBySymbols } from './services/TransactionService';
import { toValidPrice } from './utils/watchModel';
import WatchTable from './components/watch/WatchTable';
import WatchAddForm from './components/watch/WatchAddForm';

const EMPTY_MESSAGE = '아직 찜한 종목이 없습니다. 종목 발굴(오늘의 매수후보)이나 종목 분석 결과 창의 ☆ 버튼, 또는 위의 종목 추가 버튼으로 담을 수 있습니다.';
const CLOSED_ALERT = { open: false, message: '', onConfirm: null };

/** 직접 추가할 종목의 지금 가격 (모르면 null) */
async function lookupAddPrice(symbol, market) {
    const list = await fetchCurrentPricesBySymbols([symbol], market);
    return toValidPrice(list.find((p) => String(p.symbol || '').toUpperCase() === symbol)?.currentPrice);
}

/**
 * 포트폴리오 > 찜한 종목 — 사지 않고 지켜볼 종목 (시장 토글 따름)
 * 찜할 때 가격 → 현재가, 종목 발굴 순위, 메모
 */
export default function WatchList() {
    const { market } = useMarket();
    const isKr = market === MARKET.KR;
    const { items, loading, error, isWatched, add, remove, updateMemo, reload } = useWatchList(market, { refresh: true });
    const symbols = useMemo(() => items.map((x) => String(x.symbol).toUpperCase()), [items]);
    const { prices, staleSymbols, refreshing, refresh } = useWatchPrices(symbols, market);
    const rankInfo = usePickRanks(market);
    const heldSymbols = useHeldSymbols(market);
    const [alertConfig, setAlertConfig] = useState(CLOSED_ALERT);
    const [showAddForm, setShowAddForm] = useState(false);
    const [compValue, setCompValue] = useState({ open: false, data: {} });
    const [analyzingSymbol, setAnalyzingSymbol] = useState(null);
    const analyzing = useRef(false);

    const openAlert = (message, onConfirm = null) => setAlertConfig({ open: true, message, onConfirm });

    /** 직접 추가 — 이름은 종목 발굴 후보에 있으면 채우고, 없으면 심볼 */
    const handleAdd = async (symbol) => {
        if (isWatched(symbol)) {
            openAlert(`${symbol}은(는) 이미 찜한 종목입니다.`);
            return false;
        }
        try {
            const addPrice = await lookupAddPrice(symbol, market);
            await add({ symbol, companyName: rankInfo?.names?.get(symbol) || symbol, addPrice });
            return true;
        } catch (e) {
            openAlert(e.message);
            return false;
        }
    };

    const handleRemove = (item) => {
        openAlert(`${item.symbol}을(를) 찜한 종목에서 뺄까요?`, async () => {
            try {
                await remove(item.id);
            } catch (e) {
                openAlert(e.message);
            }
        });
    };

    /** 메모 저장 — 성공 여부를 돌려 편집 칸이 닫을지 정한다 */
    const handleSaveMemo = async (id, memo) => {
        try {
            await updateMemo(id, memo);
            return true;
        } catch (e) {
            openAlert(e.message);
            return false;
        }
    };

    const handleAnalyze = async (symbol) => {
        if (analyzing.current) return;
        analyzing.current = true;
        setAnalyzingSymbol(symbol);
        try {
            const { data, error: err } = await fetchCompValue(symbol, market);
            if (!err && data?.response && Object.keys(data.response).length > 0) setCompValue({ open: true, data: data.response });
            else openAlert(`${symbol}: 기업가치 계산 결과가 없거나 서버 응답을 받지 못했습니다.`);
        } finally {
            analyzing.current = false;
            setAnalyzingSymbol(null);
        }
    };

    const ctx = {
        market, prices, staleSymbols, rankInfo, heldSymbols, analyzingSymbol,
        onAnalyze: handleAnalyze, onRemove: handleRemove, onSaveMemo: handleSaveMemo,
    };

    return (
        <>
            <PageTitle />
            <div className="px-2 py-4 md:px-4">
                <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div className="flex items-center gap-2">
                        <Button onClick={() => setShowAddForm((v) => !v)} aria-expanded={showAddForm}>
                            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                            </svg>
                            <span>종목 추가</span>
                        </Button>
                        <span className="text-sm text-slate-500 dark:text-slate-400">
                            {isKr ? '국내' : '미국'} {items.length}종목{analyzingSymbol && <span className="ml-2 text-blue-600 dark:text-blue-400">({analyzingSymbol} 계산 중…)</span>}
                        </span>
                    </div>
                    <Button variant="secondary" size="sm" onClick={refresh} disabled={refreshing || items.length === 0} className="self-end md:self-auto">
                        {refreshing ? '갱신 중...' : '현재가격 갱신'}
                    </Button>
                </div>

                {showAddForm && <WatchAddForm key={market} market={market} onSubmit={handleAdd} onCancel={() => setShowAddForm(false)} />}

                {error && (
                    <div className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:bg-amber-900/30 dark:text-amber-300">
                        <span>{error}</span>
                        <Button variant="secondary" size="sm" onClick={reload}>다시 시도</Button>
                    </div>
                )}

                <WatchTable items={items} ctx={ctx} emptyMessage={loading || error ? null : EMPTY_MESSAGE} />
                {loading && <div className="mt-3 text-sm text-slate-500 dark:text-slate-400">불러오는 중…</div>}

                <CompanyValueResultModal
                    isOpen={compValue.open}
                    onClose={() => setCompValue({ open: false, data: {} })}
                    data={compValue.data}
                />
                <AlertModal
                    open={alertConfig.open}
                    message={alertConfig.message}
                    onConfirm={alertConfig.onConfirm}
                    onClose={() => setAlertConfig(CLOSED_ALERT)}
                />
            </div>
        </>
    );
}
