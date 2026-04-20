const express = require('express');
const router = express.Router();
const { getRepo, getRepoContents, getFileContent } = require('../services/githubService');

// GET /api/repos/:owner/:repo
router.get('/:owner/:repo', async (req, res, next) => {
  try {
    const { owner, repo } = req.params;
    const data = await getRepo(owner, repo);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/repos/:owner/:repo/contents?path=src/index.js
router.get('/:owner/:repo/contents', async (req, res, next) => {
  try {
    const { owner, repo } = req.params;
    const { path = '' } = req.query;
    const data = await getRepoContents(owner, repo, path);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/repos/:owner/:repo/file?path=src/index.js
router.get('/:owner/:repo/file', async (req, res, next) => {
  try {
    const { owner, repo } = req.params;
    const { path } = req.query;
    if (!path) return res.status(400).json({ error: 'path query parameter is required' });
    const data = await getFileContent(owner, repo, path);
    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
