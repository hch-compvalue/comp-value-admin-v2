import { Star } from 'lucide-react';

const SIZE = { sm: 'h-4 w-4', md: 'h-5 w-5' };

/**
 * 찜 ☆ 토글 버튼 — 찜했으면 호박색으로 채움
 * - 행 클릭(기업가치 계산 등)이 같이 실행되지 않게 클릭 전파를 막는다
 */
export default function WatchStarButton({ watched, pending = false, onToggle, size = 'sm', className = '' }) {
    const label = watched ? '찜 해제' : '찜하기';
    const handleClick = (e) => {
        e.stopPropagation();
        onToggle();
    };
    return (
        <button
            type="button"
            onClick={handleClick}
            disabled={pending}
            aria-pressed={watched}
            aria-label={label}
            title={label}
            className={`inline-flex shrink-0 items-center justify-center rounded p-0.5 transition-colors hover:bg-amber-50 disabled:opacity-50 dark:hover:bg-amber-900/30 ${
                watched ? 'text-amber-500 dark:text-amber-400' : 'text-slate-300 hover:text-amber-500 dark:text-slate-600 dark:hover:text-amber-400'
            } ${className}`}
        >
            <Star className={SIZE[size]} fill={watched ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>
    );
}
