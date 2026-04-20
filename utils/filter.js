const ALLOWED_EXTENSIONS = ['.js', '.ts', '.jsx', '.tsx', '.vue', '.svelte', '.py', '.json', '.md', '.html', '.css', '.scss'];
const PRIORITY_FILES = ['package.json', 'README.md'];
// 메인 페이지로 간주할 파일명 (주제 추정에 핵심)
const MAIN_PAGE_FILES = ['index.tsx', 'index.jsx', 'index.vue', 'index.html', 'page.tsx', 'page.jsx', 'App.tsx', 'App.jsx', 'Home.tsx', 'Home.jsx', 'Main.tsx', 'Main.jsx'];
const PRIORITY_DIRS = ['src', 'app', 'pages', 'components', 'views', 'layouts', 'features'];
const MAX_FILES = 20;
const MAX_PATH_LENGTH = 100;

function getExtension(filePath) {
  const dot = filePath.lastIndexOf('.');
  return dot !== -1 ? filePath.slice(dot) : '';
}

function isAllowedExtension(filePath) {
  return ALLOWED_EXTENSIONS.includes(getExtension(filePath));
}

function isTooLong(filePath) {
  return filePath.length > MAX_PATH_LENGTH;
}

function getPriority(filePath) {
  const fileName = filePath.split('/').pop();
  const topDir = filePath.split('/')[0];

  if (PRIORITY_FILES.includes(fileName)) return 0;
  if (MAIN_PAGE_FILES.includes(fileName)) return 1;
  if (PRIORITY_DIRS.includes(topDir)) return 2;
  return 3;
}

function filterFiles(files) {
  const prioritySet = new Set(
    files.filter((f) => PRIORITY_FILES.includes(f.split('/').pop()))
  );

  const candidates = files
    .filter((f) => !isTooLong(f) && isAllowedExtension(f))
    .sort((a, b) => getPriority(a) - getPriority(b));

  const result = [];
  const seen = new Set();

  // 반드시 포함할 파일 먼저 추가
  for (const f of prioritySet) {
    if (!seen.has(f)) {
      result.push(f);
      seen.add(f);
    }
  }

  // 나머지 candidates 추가 (최대 MAX_FILES)
  for (const f of candidates) {
    if (result.length >= MAX_FILES) break;
    if (!seen.has(f)) {
      result.push(f);
      seen.add(f);
    }
  }

  return result;
}

module.exports = { filterFiles };
