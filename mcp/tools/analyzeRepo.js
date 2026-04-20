const { analyzeRepository } = require('../../services/analyzeService');

const analyzeRepoTool = {
  name: 'analyze_github_repo',
  description: 'GitHub repository URL을 입력받아 코드 분석 결과를 반환합니다.',
  inputSchema: {
    type: 'object',
    properties: {
      repo_url: {
        type: 'string',
        description: '분석할 GitHub 레포지토리 URL (예: https://github.com/user/repo)',
      },
    },
    required: ['repo_url'],
  },
};

async function analyzeRepoHandler({ repo_url }) {
  const result = await analyzeRepository(repo_url);
  const { summary, tech_stack, features, architecture, strengths } = result.analysis;

  return { summary, tech_stack, features, architecture, strengths };
}

module.exports = { analyzeRepoTool, analyzeRepoHandler };
