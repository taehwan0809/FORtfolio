const axios = require('axios');

const openaiClient = axios.create({
  baseURL: 'https://api.openai.com/v1',
  headers: {
    Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    'Content-Type': 'application/json',
  },
});

async function analyzeCode(code, language = '') {
  const prompt = `다음 ${language} 코드를 분석하고 아래 항목을 답변해줘:
1. 코드 요약
2. 잠재적 버그 또는 문제점
3. 개선 제안

\`\`\`${language}
${code}
\`\`\``;

  const { data } = await openaiClient.post('/chat/completions', {
    model: 'gpt-4o-mini',
    messages: [
      { role: 'system', content: '너는 코드 리뷰 전문가야. 명확하고 간결하게 분석 결과를 제공해.' },
      { role: 'user', content: prompt },
    ],
    temperature: 0.3,
  });

  return data.choices[0].message.content;
}

module.exports = { analyzeCode };
