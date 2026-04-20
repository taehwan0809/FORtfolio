const axios = require('axios');

const githubClient = axios.create({
  baseURL: 'https://api.github.com',
  headers: {
    Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
    Accept: 'application/vnd.github+json',
  },
});

async function getRepo(owner, repo) {
  const { data } = await githubClient.get(`/repos/${owner}/${repo}`);
  return data;
}

async function getRepoContents(owner, repo, path = '') {
  const { data } = await githubClient.get(`/repos/${owner}/${repo}/contents/${path}`);
  return data;
}

async function getFileContent(owner, repo, filePath) {
  const { data } = await githubClient.get(`/repos/${owner}/${repo}/contents/${filePath}`);
  const content = Buffer.from(data.content, 'base64').toString('utf-8');
  return { ...data, decoded: content };
}

const EXCLUDED_DIRS = ['node_modules', '.git', 'dist'];

async function getRepoTree(owner, repo, branch = 'main') {
  const { data } = await githubClient.get(
    `/repos/${owner}/${repo}/git/trees/${branch}?recursive=1`
  );

  const files = data.tree
    .filter((item) => item.type === 'blob')
    .map((item) => item.path)
    .filter((path) => !EXCLUDED_DIRS.some((dir) => path.startsWith(`${dir}/`)));

  return files;
}

module.exports = { getRepo, getRepoContents, getFileContent, getRepoTree };
