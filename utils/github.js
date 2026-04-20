function parseGithubUrl(url) {
  try {
    const { hostname, pathname } = new URL(url.trim());

    if (hostname !== 'github.com') {
      throw new Error('GitHub URL이 아닙니다.');
    }

    const parts = pathname.replace(/^\//, '').replace(/\.git$/, '').split('/');

    if (parts.length < 2 || !parts[0] || !parts[1]) {
      throw new Error('owner와 repo를 찾을 수 없습니다.');
    }

    return { owner: parts[0], repo: parts[1] };
  } catch (err) {
    if (err.message.includes('Invalid URL')) {
      throw new Error('유효하지 않은 URL 형식입니다.');
    }
    throw err;
  }
}

module.exports = { parseGithubUrl };
