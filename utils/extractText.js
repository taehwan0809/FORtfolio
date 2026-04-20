const FRONTEND_EXTENSIONS = ['.jsx', '.tsx', '.vue', '.html', '.svelte'];

function isFrontendFile(filePath) {
  const ext = filePath.slice(filePath.lastIndexOf('.'));
  return FRONTEND_EXTENSIONS.includes(ext);
}

// JSX/HTML 태그 제거 후 텍스트 추출
function extractVisibleText(content) {
  return (
    content
      // HTML/JSX 주석 제거
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      // script / style 블록 제거 (vue, html)
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      // JSX 표현식 {} 제거
      .replace(/\{[^}]*\}/g, '')
      // HTML 태그 제거
      .replace(/<[^>]+>/g, ' ')
      // import / export 구문 제거
      .replace(/^(import|export).*$/gm, '')
      // 연속 공백·줄바꿈 정리
      .replace(/\s+/g, ' ')
      .trim()
  );
}

// 의미 있는 문자열만 필터링 (한글 포함 또는 영단어 2개 이상)
function filterMeaningfulLines(text) {
  return text
    .split(/[.!?\n]/)
    .map((s) => s.trim())
    .filter((s) => {
      if (s.length < 2 || s.length > 200) return false;
      const hasKorean = /[가-힣]/.test(s);
      const wordCount = s.split(/\s+/).filter(Boolean).length;
      return hasKorean || wordCount >= 2;
    })
    .slice(0, 30) // 최대 30개 문장
    .join('\n');
}

function extractUIText(filePath, content) {
  if (!isFrontendFile(filePath)) return null;
  const raw = extractVisibleText(content);
  const meaningful = filterMeaningfulLines(raw);
  return meaningful || null;
}

module.exports = { extractUIText, isFrontendFile };
