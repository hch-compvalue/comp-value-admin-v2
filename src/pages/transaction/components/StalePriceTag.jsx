/** 실시간 시세를 못 받아 저장된 최근 종가로 대신 보여줄 때 붙이는 표시 (국내 KIS 실패 시) */
export default function StalePriceTag() {
    return (
        <span
            className="rounded bg-amber-50 px-1 py-px text-[11px] font-medium text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
            title="실시간 시세를 받지 못해 저장된 최근 종가로 표시 중입니다. 잠시 뒤 현재가격 갱신을 다시 눌러 보세요."
        >
            종가
        </span>
    );
}
