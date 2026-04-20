const axios = require('axios');
const logger = require('../utils/logger');
const { extractUIText } = require('../utils/extractText');

const CHUNK_SIZE = 2000;
const MAX_FINAL_PROMPT_CHARS = 24000; // gpt-4o-mini 안전 범위

const openaiClient = axios.create({
  baseURL: 'https://api.openai.com/v1',
  headers: {
    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

async function chat(messages, json = false) {
  const { data } = await openaiClient.post('/chat/completions', {
    model: 'gpt-4o-mini',
    messages,
    temperature: 0.3,
    ...(json && { response_format: { type: 'json_object' } }),
  });
  return data.choices[0].message.content;
}

// 파일 내용을 2000자 단위 chunk로 분할
function chunkContent(content) {
  const chunks = [];
  for (let i = 0; i < content.length; i += CHUNK_SIZE) {
    chunks.push(content.slice(i, i + CHUNK_SIZE));
  }
  return chunks;
}

// chunk 단위로 요약
async function summarizeChunks(path, content) {
  const chunks = chunkContent(content);

  if (chunks.length === 1) {
    return content; // 분할 불필요
  }

  logger.info(`    chunk 분할: ${path} → ${chunks.length}개`);

  const summaries = await Promise.all(
    chunks.map((chunk, i) =>
      chat([
        { role: 'system', content: '코드를 간결하게 요약해. 핵심 로직과 역할 위주로 설명해.' },
        { role: 'user', content: `파일: ${path} (파트 ${i + 1}/${chunks.length})\n\n${chunk}` },
      ])
    )
  );

  return summaries.join('\n');
}

function truncateSummaries(fileSummaries) {
  const result = [];
  let total = 0;

  for (const file of fileSummaries) {
    const block = `### ${file.path}\n${file.content}`;
    if (total + block.length > MAX_FINAL_PROMPT_CHARS) {
      const remaining = MAX_FINAL_PROMPT_CHARS - total;
      if (remaining > 200) {
        result.push({ path: file.path, content: file.content.slice(0, remaining - 50) + '\n...(truncated)' });
      }
      logger.warn(`프롬프트 크기 초과로 이후 파일 제외 (${fileSummaries.length - result.length}개)`);
      break;
    }
    result.push(file);
    total += block.length;
  }

  return result;
}

function buildFinalPrompt(fileSummaries, uiTexts) {
  const truncated = truncateSummaries(fileSummaries);
  const fileBlocks = truncated
    .map(({ path, content }) => `### ${path}\n${content}`)
    .join('\n\n');

  const uiSection = uiTexts.length > 0
    ? `## 화면에 실제로 표시되는 UI 텍스트 (배너·제목·메뉴 등)\n${uiTexts.map(({ path, text }) => `[${path}]\n${text}`).join('\n\n')}\n\n---\n\n`
    : '';

  return `아래는 GitHub 프로젝트 파일들의 요약이야.
${uiSection}이 내용을 바탕으로 반드시 아래 JSON 형식으로만 응답해줘. 다른 텍스트는 포함하지 마.

{
  "topic": "프로젝트 주제를 한 문장으로. 페이지 구성, 컴포넌트, 라우팅, API 연동 등 프론트엔드 단서를 최대한 활용해서 구체적으로 작성. (예: Next.js 기반 공지사항 커뮤니티 플랫폼, React + Tailwind 포트폴리오 사이트 등)",
  "summary": "프로젝트 목적과 개요를 2~3문장으로 설명",
  "tech_stack": ["사용된 언어, 프레임워크, 라이브러리 목록"],
  "features": ["주요 기능을 항목별로 나열"],
  "architecture": "폴더 구조와 코드 설계 방식 설명",
  "strengths": ["이 프로젝트 또는 개발자의 강점을 항목별로 분석"]
}

---

${fileBlocks}`;
}

async function analyzeProject(files) {
  if (!files || files.length === 0) {
    throw new Error('분석할 파일이 없습니다.');
  }

  // UI 텍스트 추출 (프론트엔드 파일에서 가시 텍스트 수집)
  const uiTexts = files
    .map(({ path, content }) => ({ path, text: extractUIText(path, content) }))
    .filter(({ text }) => text);

  if (uiTexts.length > 0) {
    logger.info(`UI 텍스트 추출: ${uiTexts.map((f) => f.path).join(', ')}`);
  }

  // 각 파일을 chunk 단위로 요약
  logger.info('파일 내용 청킹 및 요약 중...');
  const fileSummaries = await Promise.all(
    files.map(async ({ path, content }) => ({
      path,
      content: await summarizeChunks(path, content),
    }))
  );

  // 전체 요약 생성
  logger.info('최종 프로젝트 분석 요청 중...');
  const raw = await chat(
    [
      {
        role: 'system',
        content:
          '너는 시니어 소프트웨어 엔지니어야. 코드를 분석해서 요청된 JSON 형식으로만 응답해. 마크다운 코드 블록 없이 순수 JSON만 반환해.',
      },
      { role: 'user', content: buildFinalPrompt(fileSummaries, uiTexts) },
    ],
    true
  );

  try {
    const result = JSON.parse(raw);
    return {
      topic: result.topic ?? '',
      summary: result.summary ?? '',
      tech_stack: result.tech_stack ?? [],
      features: result.features ?? [],
      architecture: result.architecture ?? '',
      strengths: result.strengths ?? [],
    };
  } catch {
    throw new Error('OpenAI 응답을 JSON으로 파싱할 수 없습니다.');
  }
}

module.exports = { analyzeProject };
