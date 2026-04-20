const { parseGithubUrl } = require('../utils/github');
const { filterFiles } = require('../utils/filter');
const { getRepoTree, getFileContent } = require('./githubService');
const { analyzeProject } = require('./aiService');
const logger = require('../utils/logger');

async function analyzeRepository(repoUrl) {
  // 1. URL 파싱
  logger.info(`[1/5] URL 파싱: ${repoUrl}`);
  const { owner, repo } = parseGithubUrl(repoUrl);

  // 2. 파일 구조 가져오기
  logger.info(`[2/5] 파일 구조 조회: ${owner}/${repo}`);
  const allFiles = await getRepoTree(owner, repo);

  if (allFiles.length === 0) {
    throw new Error('레포지토리에서 파일을 찾을 수 없습니다.');
  }

  // 3. 파일 필터링
  logger.info(`[3/5] 파일 필터링 (전체 ${allFiles.length}개)`);
  const filteredFiles = filterFiles(allFiles);
  logger.info(`      → ${filteredFiles.length}개 선택`);

  // 4. 파일 내용 가져오기
  logger.info(`[4/5] 파일 내용 수집 중...`);
  const files = await Promise.allSettled(
    filteredFiles.map((path) => getFileContent(owner, repo, path))
  ).then((results) =>
    results
      .map((result, i) => {
        if (result.status === 'fulfilled') {
          return { path: filteredFiles[i], content: result.value.decoded };
        }
        logger.warn(`파일 로드 실패: ${filteredFiles[i]}`);
        return null;
      })
      .filter(Boolean)
  );

  if (files.length === 0) {
    throw new Error('파일 내용을 가져오는 데 모두 실패했습니다.');
  }

  // 5. OpenAI로 분석 요청
  logger.info(`[5/5] AI 분석 요청 (${files.length}개 파일)`);
  const analysis = await analyzeProject(files);

  // 6. 결과 반환
  return {
    repo: { owner, repo, url: repoUrl },
    files_analyzed: files.map((f) => f.path),
    analysis,
  };
}

module.exports = { analyzeRepository };
