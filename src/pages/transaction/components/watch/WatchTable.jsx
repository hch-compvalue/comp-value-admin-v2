import { Search, Trash2 } from 'lucide-react';
import { fmtPrice } from '@/util/MarketUtil';
import { PICK_TOP_N } from '@/util/ValidationGuide';
import { WATCH_COLUMNS } from '../../constants';
import { fmtDate } from '../../utils/formatters';
import { toneOf, fmtSignedPct } from '../holdings/tone';
import { calcChangePct, classifyRank, elapsedDays, elapsedLabel, parseWatchDate, toValidPrice, RANK_KIND } from '../../utils/watchModel';
import StalePriceTag from '../StalePriceTag';
import WatchMemoEditor from './WatchMemoEditor';

const ALIGN = { left: 'text-left', right: 'text-right', center: 'text-center' };
const UNKNOWN = '—';
const RANK_STYLE = {
    [RANK_KIND.TOP]: 'font-semibold text-blue-600 dark:text-blue-400',
    [RANK_KIND.RANKED]: 'text-slate-500 dark:text-slate-400',
    [RANK_KIND.OUTSIDE]: 'text-slate-400 dark:text-slate-500',
    [RANK_KIND.UNKNOWN]: '',
};

const upper = (symbol) => String(symbol || '').toUpperCase();
const priceText = (v, market) => (toValidPrice(v) == null ? UNKNOWN : fmtPrice(v, market));

function SymbolCell({ item, ctx }) {
    const held = ctx.heldSymbols?.has(upper(item.symbol));
    const showName = item.companyName && item.companyName !== item.symbol;
    return (
        <div className="min-w-0">
            <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-900 dark:text-slate-100">{item.symbol}</span>
                {held && <span className="rounded bg-blue-50 px-1.5 py-px text-[11px] font-medium text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">보유 중</span>}
            </div>
            {showName && <div className="truncate text-xs text-slate-500 dark:text-slate-400" title={item.companyName}>{item.companyName}</div>}
        </div>
    );
}

function AddedAtCell({ item }) {
    const date = parseWatchDate(item.createdAt);
    return (
        <div className="leading-tight">
            <div className="text-slate-600 dark:text-slate-300">{date ? fmtDate(date) : UNKNOWN}</div>
            <div className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">{elapsedLabel(elapsedDays(item.createdAt))}</div>
        </div>
    );
}

function PriceCell({ item, ctx }) {
    const current = ctx.prices.get(upper(item.symbol));
    const pct = calcChangePct(item.addPrice, current);
    return (
        <div className="inline-flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5">
            <span className="text-slate-400 dark:text-slate-500">{priceText(item.addPrice, ctx.market)}</span>
            <span className="text-slate-300 dark:text-slate-600" aria-hidden="true">→</span>
            <span className="font-medium text-slate-800 dark:text-slate-100">{priceText(current, ctx.market)}</span>
            {current != null && ctx.staleSymbols?.has(upper(item.symbol)) && <StalePriceTag />}
            {pct != null && (
                <span className={`min-w-16 rounded-md px-1.5 py-0.5 text-center text-xs font-semibold ${toneOf(pct).pill}`}>{fmtSignedPct(pct)}</span>
            )}
        </div>
    );
}

function RankCell({ item, ctx }) {
    const { kind, label } = classifyRank(ctx.rankInfo, upper(item.symbol));
    const title = kind === RANK_KIND.UNKNOWN ? undefined : `종목 발굴 가치점수 순위 (상위 ${PICK_TOP_N}위 파랑)${ctx.rankInfo?.baseDate ? ` · 기준일 ${ctx.rankInfo.baseDate}` : ''}`;
    return <span className={`text-sm ${RANK_STYLE[kind]}`} title={title}>{label}</span>;
}

function ActionsCell({ item, ctx }) {
    const btn = 'inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-400 transition-colors disabled:opacity-40';
    return (
        <div className="inline-flex items-center gap-1">
            <button
                type="button"
                onClick={() => ctx.onAnalyze(item.symbol)}
                disabled={ctx.analyzingSymbol === item.symbol}
                className={`${btn} hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400`}
                title="기업가치 계산 결과 보기"
                aria-label={`${item.symbol} 기업가치 계산 결과 보기`}
            >
                <Search className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
                type="button"
                onClick={() => ctx.onRemove(item)}
                className={`${btn} hover:bg-orange-50 hover:text-orange-600 dark:hover:bg-orange-900/30 dark:hover:text-orange-400`}
                title="찜 해제"
                aria-label={`${item.symbol} 찜 해제`}
            >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
        </div>
    );
}

/** 컬럼 key → 셀 (constants WATCH_COLUMNS 와 1:1) */
const CELLS = {
    symbol: (item, ctx) => <SymbolCell item={item} ctx={ctx} />,
    addedAt: (item) => <AddedAtCell item={item} />,
    price: (item, ctx) => <PriceCell item={item} ctx={ctx} />,
    rank: (item, ctx) => <RankCell item={item} ctx={ctx} />,
    memo: (item, ctx) => <WatchMemoEditor memo={item.memo} onSave={(memo) => ctx.onSaveMemo(item.id, memo)} />,
    actions: (item, ctx) => <ActionsCell item={item} ctx={ctx} />,
};

/**
 * 찜한 종목 테이블 — 보유종목 표처럼 좁은 화면은 가로 스크롤 + 종목 열 고정
 * @param ctx { market, prices, staleSymbols, rankInfo, heldSymbols, analyzingSymbol, onAnalyze, onRemove, onSaveMemo }
 */
export default function WatchTable({ items, ctx, emptyMessage }) {
    return (
        <div className="max-h-[70vh] overflow-auto rounded-xl border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-800">
            <table className="w-full min-w-[760px] table-fixed border-separate border-spacing-0 whitespace-nowrap text-sm tabular-nums [&_tbody_tr:last-child_td]:border-b-0">
                <colgroup>
                    {WATCH_COLUMNS.map((col) => <col key={col.key} className={col.width} />)}
                </colgroup>
                <thead>
                    <tr>
                        {WATCH_COLUMNS.map((col, i) => (
                            <th
                                key={col.key}
                                scope="col"
                                className={`sticky top-0 border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 ${i === 0 ? 'left-0 z-30' : 'z-20'} ${ALIGN[col.align]}`}
                            >
                                {col.label}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {items.length === 0 && emptyMessage && (
                        <tr>
                            <td colSpan={WATCH_COLUMNS.length} className="whitespace-normal px-6 py-16 text-center text-sm text-slate-500 dark:text-slate-400">{emptyMessage}</td>
                        </tr>
                    )}
                    {items.map((item) => (
                        <tr key={item.id} className="group bg-row-base text-slate-800 transition-colors hover:bg-row-hover dark:text-slate-100">
                            {WATCH_COLUMNS.map((col, i) => (
                                <td
                                    key={col.key}
                                    className={`border-b border-slate-100 px-4 py-3 align-middle dark:border-slate-700/60 ${ALIGN[col.align]} ${i === 0 ? 'sticky left-0 z-10 bg-inherit' : ''}`}
                                >
                                    {CELLS[col.key](item, ctx)}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
