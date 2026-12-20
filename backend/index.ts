import { config } from "dotenv";
import { resolve } from "node:path";
import { findProjectRoot } from "./paths.js";

// .env lives at the project root. Found by walking up to package.json rather
// than a fixed number of `../` segments, so it resolves correctly whether
// this runs from source (tsx) or compiled output, and no matter what working
// directory the MCP host launches this server from.
const PROJECT_ROOT = findProjectRoot(import.meta.url);
config({ path: resolve(PROJECT_ROOT, ".env") });

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { sendEmail, sendEmailInputSchema } from "./tools/sendEmail.js";
import { startApiServer } from "./api/server.js";
import { ensureDatabaseReady } from "./database/database.js";
import { startReminderScheduler } from "./reminders/scheduler.js";

const server = new McpServer({
  name: "unhinged-debt-collector-mcp-server",
  version: "0.1.0",
});

server.tool(
  "send_email",
  "Send a plain-text email via Resend. Requires confirm=true; otherwise nothing is sent.",
  sendEmailInputSchema.shape,
  async (input) => {
    const result = await sendEmail(input);
    const text =
      result.success && result.messageId !== undefined
        ? `${result.message} (id: ${result.messageId})`
        : result.message;
    return {
      content: [{ type: "text", text }],
      isError: !result.success,
    };
  }
);

// The automatic reminder scheduler (backend/reminders/scheduler.ts) sends real emails
// on its own timer, with no human approval, for as long as a debt stays UNPAID — running it from
// more than one instance at once against the same database would double- or triple-send the exact
// same escalating follow-up to the same person. So only the actually-deployed Railway instance runs it by default, with the equivalent
// local opt-in (ENABLE_REMINDER_SCHEDULER=true) for testing it from your own machine — only when
// you're sure nothing else (including the deployed instance) is also running it.
function shouldRunReminderScheduler(): boolean {
  return Boolean(process.env.RAILWAY_ENVIRONMENT) || process.env.ENABLE_REMINDER_SCHEDULER === "true";
}

async function main() {
  try {
    await ensureDatabaseReady();
    console.log("[db] Connected to Postgres and schema is up to date.");
  } catch (error) {
    console.error("[db] Failed to connect to Postgres — check DATABASE_URL:", error);
    process.exit(1);
  }

  const transport = new StdioServerTransport();
  await server.connect(transport);
  if (shouldRunReminderScheduler()) {
    startReminderScheduler();
  } else {
    console.log(
      "[reminder-scheduler] Skipping the automatic reminder scheduler on this instance (not Railway, " +
        "ENABLE_REMINDER_SCHEDULER not set) so it doesn't double-send follow-ups alongside the deployed instance. " +
        "Manually sending a debt's first reminder still works normally."
    );
  }
  startApiServer();
}

main().catch((error) => {
  console.error("Failed to start MCP server:", error);
  process.exit(1);
});
