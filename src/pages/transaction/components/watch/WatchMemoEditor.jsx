import { useRef, useState } from 'react';
import { WATCH_MEMO_MAX } from '../../utils/watchModel';

/**
 * 찜 메모 — 눌러서 바로 고치기 (Enter·포커스 이탈 = 저장, Esc = 취소)
 * @param {(memo: string) => Promise<boolean>} onSave 성공 여부 (실패 메시지는 호출부가 표시)
 */
export default function WatchMemoEditor({ memo, onSave }) {
    const [editing, setEditing] = useState(false);
    const [draft, setDraft] = useState('');
    const [saving, setSaving] = useState(false);
    const finished = useRef(false);   // Enter 저장 뒤 이어지는 blur 로 두 번 저장되지 않게

    const startEdit = () => {
        finished.current = false;
        setDraft(memo || '');
        setEditing(true);
    };

    const commit = async () => {
        if (finished.current) return;
        finished.current = true;
        const next = draft.trim();
        if (next === (memo || '')) {
            setEditing(false);
            return;
        }
        setSaving(true);
        const ok = await onSave(next);
        setSaving(false);
        if (ok) setEditing(false);
        else finished.current = false;   // 실패하면 입력 유지 (다시 저장 가능)
    };

    const cancel = () => {
        finished.current = true;
        setEditing(false);
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault();
            commit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            cancel();
        }
    };

    if (editing) {
        return (
            <input
                autoFocus
                value={draft}
                maxLength={WATCH_MEMO_MAX}
                disabled={saving}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                onBlur={commit}
                placeholder={`메모 (최대 ${WATCH_MEMO_MAX}자)`}
                aria-label="메모 입력 (Enter 저장, Esc 취소)"
                className="w-full rounded-md border border-blue-400 bg-white px-2 py-1 text-sm text-slate-800 outline-none ring-2 ring-blue-100 disabled:opacity-60 dark:border-blue-500 dark:bg-slate-900 dark:text-slate-100 dark:ring-blue-900/40"
            />
        );
    }

    return (
        <button
            type="button"
            onClick={startEdit}
            title={memo ? `${memo}\n(눌러서 고치기)` : '눌러서 메모 추가'}
            className="block w-full truncate rounded-md px-2 py-1 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-700/60"
        >
            {memo
                ? <span className="text-slate-700 dark:text-slate-200">{memo}</span>
                : <span className="text-slate-400 dark:text-slate-500">+ 메모</span>}
        </button>
    );
}
