// Usage: npm run capture:pages <script> <paths-file>
// Captures many pages of an open script in one run: the steps Claude takes by hand in the
// `real-site` browser (navigate, run the capture bundle, capture:save), driven from here
// through the same guarded Playwright MCP server, with the same guard arguments. It uses only
// browser_navigate, browser_wait_for and browser_evaluate. <paths-file> holds one path per
// line, such as /contact/, on the script's own site. It refuses without a passed
// `npm run test:guard`, like the `real-site` entry.
import {
  CACHE_DIRECTORY,
  GUARD_CONFIG_ENV,
  PLAYWRIGHT_MCP_CLI,
  REAL_SITE_OUTPUT_DIRECTORY,
  allowedOrigins,
  guardConfig,
  guardedBrowserArguments,
  hasPassedGuardTest,
  openScripts,
  originOfMatch,
  writeInitScript,
} from "../shared/dev/real-site/guard.ts";
import { REPO_ROOT, selectScripts } from "./scripts.ts";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { Script } from "./scripts.ts";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import fs from "node:fs";
import { inSequence } from "../shared/dev/restyle/in-sequence.ts";
import path from "node:path";
import { spawnSync } from "node:child_process";

/** How long a page gets to run its scripts before the capture, in seconds. */
const SETTLE_SECONDS = 2;
const RESULT_DIRECTORY = path.join(REAL_SITE_OUTPUT_DIRECTORY, "captures");

function refuse(message: string): never {
  console.error(`capture:pages: ${message}`);
  process.exit(1);
}

/** The script's own site: the first `@match` origin without a wildcard. */
function siteOrigin(script: Script): string {
  const origin = script.config.match.map((pattern) => originOfMatch(pattern)).find(Boolean);
  return origin ?? refuse(`${script.id} has no @match without a wildcard`);
}

function captureBundle(script: Script): string {
  const built = spawnSync(process.execPath, ["build/capture-bundle.ts", script.id], {
    cwd: REPO_ROOT,
    stdio: "inherit",
  });
  if (built.status !== 0) {
    refuse("npm run capture:bundle failed");
  }
  return fs.readFileSync(path.join(REAL_SITE_OUTPUT_DIRECTORY, `${script.id}-capture.js`), "utf8");
}

/** Connects to a guarded Playwright MCP server, as the `real-site` entry starts it. */
async function openGuardedBrowser(script: Script): Promise<Client> {
  const scripts = openScripts();
  const config = guardConfig(scripts);
  const args = guardedBrowserArguments({
    allowedOrigins: allowedOrigins(scripts),
    initScriptFile: writeInitScript(config, path.join(CACHE_DIRECTORY, "capture-pages")),
    outputDirectory: REAL_SITE_OUTPUT_DIRECTORY,
    profileDirectory: path.join(CACHE_DIRECTORY, script.id, "capture-profile"),
  });
  const client = new Client({ name: "capture-pages", version: "1" });
  const env = { ...process.env, [GUARD_CONFIG_ENV]: JSON.stringify(config) };
  await client.connect(
    new StdioClientTransport({
      args: [PLAYWRIGHT_MCP_CLI, ...args],
      command: process.execPath,
      env,
    }),
  );
  return client;
}

/** Captures one page into a result file and saves its fixtures; returns false when it failed. */
async function captureAndSave(
  client: Client,
  page: { url: string; resultFile: string },
  run: { script: Script; bundle: string },
): Promise<boolean> {
  await client.callTool({ arguments: { url: page.url }, name: "browser_navigate" });
  await client.callTool({ arguments: { time: SETTLE_SECONDS }, name: "browser_wait_for" });
  await client.callTool({
    arguments: { filename: page.resultFile, function: run.bundle },
    name: "browser_evaluate",
  });
  const saved = spawnSync(
    process.execPath,
    ["build/capture-save.ts", run.script.id, page.resultFile],
    { cwd: REPO_ROOT, stdio: "inherit" },
  );
  return saved.status === 0;
}

const [name, pathsFile] = process.argv.slice(2);
const [script] = selectScripts(name ?? "");
if (script === undefined || pathsFile === undefined) {
  refuse("usage: npm run capture:pages <script> <paths-file>");
}
if (script.config.mode !== "open") {
  refuse(`${script.id} is not open. Sealed sites are never opened.`);
}
if (!hasPassedGuardTest()) {
  refuse("npm run test:guard has not passed on the current guard. Run it first.");
}
const origin = siteOrigin(script);
const paths = fs
  .readFileSync(pathsFile, "utf8")
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => line.startsWith("/"));
const run = { bundle: captureBundle(script), script };
fs.mkdirSync(RESULT_DIRECTORY, { recursive: true });
const client = await openGuardedBrowser(script);
const results = await inSequence([...paths.entries()], async ([index, pagePath]) => {
  const resultFile = path.join(RESULT_DIRECTORY, `${script.id}-${index}.json`);
  console.log(`${index + 1}/${paths.length} ${pagePath}`);
  return {
    isSaved: await captureAndSave(client, { resultFile, url: origin + pagePath }, run),
    pagePath,
  };
});
const failed = results.filter(({ isSaved }) => !isSaved).map(({ pagePath }) => pagePath);
await client.close();
console.log(`Captured ${paths.length - failed.length} of ${paths.length} pages.`);
if (failed.length > 0) {
  refuse(`failed: ${failed.join(" ")}`);
}
