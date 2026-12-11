/** 문단 끝 <br> — 빈 줄(`<p><br></p>`)과 글자 뒤 남은 <br>. 편집기에서는 줄로 보이지 않음 */
const TRAILING_BR_IN_P = /<br\s*\/?>\s*<\/p>/gi;
/** 문단 경계 */
const PARAGRAPH_BOUNDARY = /<\/p>\s*<p[^>]*>/gi;
const LEADING_P_OPEN = /^<p[^>]*>/;
const TRAILING_P_CLOSE = /<\/p>$/;

/**
 * 게시글 상세 표시용 HTML
 * - 문단 경계를 <br> 로 바꿔 복사 시 줄이 두 배로 늘지 않게 함 (2026-02 복사 수정)
 * - 그 전에 문단 끝 <br> 를 지워 빈 줄이 두 번 세지지 않게 함 (편집기와 같은 줄 수)
 */
export function toBoardViewHtml(content) {
    return (content || '')
        .replace(TRAILING_BR_IN_P, '</p>')
        .replace(PARAGRAPH_BOUNDARY, '<br>')
        .replace(LEADING_P_OPEN, '')
        .replace(TRAILING_P_CLOSE, '');
}
