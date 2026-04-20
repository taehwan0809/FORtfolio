const express = require('express');
const router = express.Router();
const { analyzeCode } = require('../services/openaiService');
const { getFileContent } = require('../services/githubService');

// POST /api/analysis
// Body: { code, language }
router.post('/', async (req, res, next) => {
  try {
    const { code, language = '' } = req.body;
    if (!code) return res.status(400).json({ error: 'code is required' });
    const result = await analyzeCode(code, language);
    res.json({ analysis: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/analysis/repo-file
// Body: { owner, repo, path, language }
router.post('/repo-file', async (req, res, next) => {
  try {
    const { owner, repo, path, language = '' } = req.body;
    if (!owner || !repo || !path) {
      return res.status(400).json({ error: 'owner, repo, path are required' });
    }
    const file = await getFileContent(owner, repo, path);
    const result = await analyzeCode(file.decoded, language);
    res.json({ file: path, analysis: result });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
