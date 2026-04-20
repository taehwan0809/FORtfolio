require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} = require('@modelcontextprotocol/sdk/types.js');

const { analyzeRepoTool, analyzeRepoHandler } = require('./tools/analyzeRepo');

const server = new Server(
  { name: 'github-analyzer', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

// 사용 가능한 tool 목록 반환
server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [analyzeRepoTool],
}));

// tool 호출 처리
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === 'analyze_github_repo') {
    try {
      const result = await analyzeRepoHandler(args);
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    } catch (err) {
      return {
        content: [{ type: 'text', text: `Error: ${err.message}` }],
        isError: true,
      };
    }
  }

  return {
    content: [{ type: 'text', text: `Unknown tool: ${name}` }],
    isError: true,
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main();
