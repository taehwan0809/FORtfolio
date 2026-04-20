const logger = require('./logger');

// 에러 분류 및 사용자 메시지 변환
function classifyError(err) {
  const githubStatus = err.response?.status;
  const errorUrl = err.config?.baseURL || '';
  const isGitHub = errorUrl.includes('github.com');
  const isOpenAI = errorUrl.includes('openai.com');

  // 잘못된 GitHub URL
  if (
    err.message.includes('GitHub URL이 아닙니다') ||
    err.message.includes('owner와 repo를 찾을 수 없습니다') ||
    err.message.includes('유효하지 않은 URL 형식입니다')
  ) {
    return {
      status: 400,
      code: 'INVALID_GITHUB_URL',
      message: '올바른 GitHub URL을 입력해주세요. (예: https://github.com/user/repo)',
    };
  }

  // GitHub API 에러
  if (isGitHub) {
    if (githubStatus === 404) {
      return {
        status: 404,
        code: 'REPO_NOT_FOUND',
        message: '레포지토리를 찾을 수 없습니다. URL과 공개 여부를 확인해주세요.',
      };
    }
    if (githubStatus === 403) {
      const isRateLimit =
        err.response?.headers?.['x-ratelimit-remaining'] === '0' ||
        err.response?.data?.message?.toLowerCase().includes('rate limit');
      return {
        status: 429,
        code: isRateLimit ? 'GITHUB_RATE_LIMIT' : 'GITHUB_FORBIDDEN',
        message: isRateLimit
          ? 'GitHub API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.'
          : 'GitHub 리소스에 접근할 권한이 없습니다. GITHUB_TOKEN을 확인해주세요.',
      };
    }
    if (githubStatus === 401) {
      return {
        status: 401,
        code: 'GITHUB_UNAUTHORIZED',
        message: 'GitHub 인증에 실패했습니다. GITHUB_TOKEN을 확인해주세요.',
      };
    }
  }

  // OpenAI API 에러
  if (isOpenAI) {
    if (githubStatus === 401) {
      return {
        status: 401,
        code: 'OPENAI_UNAUTHORIZED',
        message: 'OpenAI 인증에 실패했습니다. OPENAI_API_KEY를 확인해주세요.',
      };
    }
    if (githubStatus === 429) {
      return {
        status: 429,
        code: 'OPENAI_RATE_LIMIT',
        message: 'OpenAI API 요청 한도를 초과했습니다. 잠시 후 다시 시도해주세요.',
      };
    }
    if (githubStatus === 400) {
      return {
        status: 400,
        code: 'OPENAI_BAD_REQUEST',
        message: 'OpenAI 요청이 올바르지 않습니다. 입력 내용을 확인해주세요.',
      };
    }
    if (githubStatus >= 500) {
      return {
        status: 502,
        code: 'OPENAI_SERVER_ERROR',
        message: 'OpenAI 서버 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
      };
    }
    return {
      status: 502,
      code: 'OPENAI_ERROR',
      message: `OpenAI API 오류가 발생했습니다: ${err.response?.data?.error?.message ?? err.message}`,
    };
  }

  // 기타
  return {
    status: err.status || 500,
    code: 'INTERNAL_ERROR',
    message: '서버 내부 오류가 발생했습니다. 잠시 후 다시 시도해주세요.',
  };
}

function errorHandler(err, req, res, next) {
  const { status, code, message } = classifyError(err);

  const detail = err.response?.data?.error?.message || err.response?.data?.message || '';
  logger.error(`${req.method} ${req.path} - [${code}] ${err.message}${detail ? ` | ${detail}` : ''}`);

  res.status(status).json({ error: { code, message } });
}

module.exports = { errorHandler };
