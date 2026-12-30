// Values injected by scripts/build.mjs at build time.
declare const __OPENAI_API_KEY__: string;
declare const __ANTHROPIC_API_KEY__: string;
/** Exa web search, for Ask's web_search and read_url. */
declare const __EXA_API_KEY__: string;
declare const __MCP_TOKENS__: { full: string; read: string };
/** EASYDIGEST_MODEL from .env (default gpt-6-luna). */
declare const __DEFAULT_MODEL__: string;
declare const __TEST_BUILD__: boolean;
declare const __MCP_PORT__: number;

declare module '*.css' {
  const css: string;
  export default css;
}

declare module 'pdfjs-dist/legacy/build/pdf.worker.mjs';
