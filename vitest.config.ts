import { defineConfig } from 'vitest/config';

export default defineConfig({
  define: { __MCP_PORT__: '8765' },
  test: { include: ['tests/unit/**/*.test.ts'] },
});
