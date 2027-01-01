// Values injected by scripts/build.mjs at build time.
declare const __OPENAI_API_KEY__: string;
declare const __ANTHROPIC_API_KEY__: string;
declare const __MCP_TOKEN__: string;
/** EASYDIGEST_MODEL from .env (default gpt-6-luna). */
declare const __DEFAULT_MODEL__: string;
declare const __TEST_BUILD__: boolean;
declare const __MCP_PORT__: number;
declare const __HOSTED_MCP_URL__: string;
declare const __FIREBASE_WEB_CONFIG__: { apiKey: string; projectId: string; appId: string; authDomain: string } | null;
declare const __GOOGLE_SIGN_IN_ENABLED__: boolean;
declare const __GOOGLE_WEB_CLIENT_ID__: string;
declare const __FIREBASE_AUTH_EMULATOR__: string;

declare module '*.css' {
  const css: string;
  export default css;
}

declare module 'pdfjs-dist/legacy/build/pdf.worker.mjs';
