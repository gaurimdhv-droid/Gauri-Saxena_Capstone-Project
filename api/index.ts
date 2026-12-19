// Vercel entry point for the API. Vercel routes every /api/* request here.
// It only builds the Express app; it does NOT start the Telegram poller,
// schedulers, or MCP server. Those run on Railway (see backend/index.ts).
import { createApp } from "../backend/api/server.js";

export default createApp();
