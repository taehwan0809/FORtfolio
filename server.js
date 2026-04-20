require('dotenv').config();

const express = require('express');
const { errorHandler } = require('./utils/errorHandler');
const logger = require('./utils/logger');

const repoRoutes = require('./controllers/repoController');
const analysisRoutes = require('./controllers/analysisController');
const analyzeRoutes = require('./controllers/analyzeController');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Routes
app.use('/api/repos', repoRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/analyze', analyzeRoutes);

app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.get('/privacy', (req, res) => {
  res.send(`
    <html><body style="font-family:sans-serif;max-width:600px;margin:40px auto;padding:0 20px">
      <h1>Privacy Policy</h1>
      <p>This API analyzes public GitHub repositories using the GitHub API and OpenAI API.</p>
      <h2>Data Collection</h2>
      <p>We do not store any user data or repository contents. All analysis is performed in real-time and discarded after the response is returned.</p>
      <h2>Third-party Services</h2>
      <ul>
        <li>GitHub API: used to fetch public repository file contents.</li>
        <li>OpenAI API: used to analyze code and generate summaries.</li>
      </ul>
      <h2>Contact</h2>
      <p>For questions, please open an issue on the project repository.</p>
    </body></html>
  `);
});

// Global error handler
app.use(errorHandler);

app.listen(PORT, () => {
  logger.info(`MCP Server running on http://localhost:${PORT}`);
});
