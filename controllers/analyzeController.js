const express = require('express');
const router = express.Router();
const { analyzeRepository } = require('../services/analyzeService');

// POST /analyze
router.post('/', async (req, res, next) => {
  try {
    const { repoUrl } = req.body;
    if (!repoUrl) {
      return res.status(400).json({ error: 'repoUrl은 필수입니다.' });
    }
    const result = await analyzeRepository(repoUrl);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
