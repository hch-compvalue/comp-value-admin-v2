import { useState } from 'react';
import Button from '@/component/common/button/Button';
import { MARKET } from '@/util/MarketUtil';
import { normalizeSymbol } from '../../utils/watchModel';

/**
 * 찜 직접 추가 — 미국 티커 / 국내 6자리 종목코드
 * @param {(symbol: string) => Promise<boolean>} onSubmit 정리된 심볼로 추가, 성공 여부
 */
export default function WatchAddForm({ market, onSubmit, onCancel }) {
    const isKr = market === MARKET.KR;
    const [input, setInput] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const symbol = normalizeSymbol(input, market);
        if (!symbol) {
            setError(isKr ? '6자리 종목코드를 입력하세요. (예: 005930)' : '티커를 영문으로 입력하세요. (예: AAPL)');
            return;
        }
        setError('');
        setSubmitting(true);
        const ok = await onSubmit(symbol);
        setSubmitting(false);
        if (ok) setInput('');
    };

    return (
        <form onSubmit={handleSubmit} className="mb-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
            <div className="flex flex-wrap items-center gap-2">
                <input
                    autoFocus
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Escape' && onCancel()}
                    placeholder={isKr ? '종목코드 6자리 (예: 005930)' : '티커 (예: AAPL)'}
                    aria-label={isKr ? '종목코드' : '티커'}
                    inputMode={isKr ? 'numeric' : 'text'}
                    className="min-w-0 flex-1 basis-40 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm uppercase text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:ring-blue-900/40"
                />
                <Button type="submit" size="sm" disabled={submitting || !input.trim()}>{submitting ? '추가 중…' : '찜하기'}</Button>
                <Button variant="secondary" size="sm" onClick={onCancel}>닫기</Button>
            </div>
            {error && <p className="mt-2 text-xs text-orange-600 dark:text-orange-400">{error}</p>}
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">지금 가격을 찜할 때 가격으로 함께 저장합니다.</p>
        </form>
    );
}
