#!/usr/bin/env node
/* Connects programs that start MCP servers on your computer with SocialRows. It passes every message on and adds your key.
   No dependencies. Nothing is stored. */
"use strict";
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const { createInterface } = require("node:readline");

const me = JSON.parse(readFileSync(join(__dirname, "package.json"), "utf8"));
const known = JSON.parse(readFileSync(join(__dirname, "tools.json"), "utf8"));
const url = process.env.SOCIALROWS_URL || me.socialrows.url;
const key = (process.env.SOCIALROWS_API_KEY || "").trim();
const VERSION = "io.modelcontextprotocol/protocolVersion", INFO = "io.modelcontextprotocol/serverInfo";
const HELP = `Get a free key at https://socialrows.com/dashboard/api-keys and set it as SOCIALROWS_API_KEY, or let the installer do it: npx -y ${me.name} install claude (or codex, cursor, claude-desktop).`;
let agreed = "";  // the version both sides chose, older programs say it only once

const say = m => process.stdout.write(JSON.stringify(m) + "\n");
const fail = (id, code, message) => say({ jsonrpc: "2.0", id, error: { code, message } });

/* Without a key people can still look at the tools. */
function withoutKey({ id, method, params }) {
  const now = params?._meta?.[VERSION], done = r => say({ jsonrpc: "2.0", id, result: now ? { resultType: "complete", ...r, _meta: { [INFO]: known.info } } : r });
  if (method === "initialize") return done({ protocolVersion: known.old.includes(params?.protocolVersion) ? params.protocolVersion : known.old[0], capabilities: { tools: {} }, serverInfo: known.info, instructions: known.guide });
  if (method === "server/discover") return done({ supportedVersions: [known.new, ...known.old], capabilities: { tools: {} }, instructions: known.guide, ttlMs: 3600000, cacheScope: "public" });
  if (method === "tools/list") return done({ tools: known.tools, ...(now ? { ttlMs: 3600000, cacheScope: "public" } : {}) });
  if (method === "ping") return done({});
  if (method === "tools/call") return done({ content: [{ type: "text", text: `SocialRows needs a key. ${HELP}` }], isError: true });
  fail(id, -32601, `Method not found: ${method}`);
}

async function pass(line) {
  let m;
  try { m = JSON.parse(line); } catch { return fail(null, -32700, "This isn't JSON."); }
  if (!m || typeof m !== "object" || Array.isArray(m)) return fail(null, -32600, "Send one message per line.");
  const asks = m.id !== undefined && m.method !== undefined;
  if (!key) return asks ? withoutKey(m) : undefined;
  const now = m.params?._meta?.[VERSION];
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${key}`, "User-Agent": `${me.name}/${me.version}` };
  if (now) {  // the newer standard repeats these in the headers
    headers["MCP-Protocol-Version"] = now; headers["Mcp-Method"] = String(m.method);
    if (m.method === "tools/call") headers["Mcp-Name"] = `=?base64?${Buffer.from(String(m.params.name)).toString("base64")}?=`;
  } else if (agreed && m.method !== "initialize") headers["MCP-Protocol-Version"] = agreed;
  try {
    const r = await fetch(url, { method: "POST", headers, body: JSON.stringify(m), signal: AbortSignal.timeout(120000) });
    if (!asks) return;
    if (r.status === 401) return fail(m.id, -32001, `SocialRows doesn't know this key. ${HELP}`);
    const d = await r.json().catch(() => null);
    if (d?.jsonrpc !== "2.0") return fail(m.id, -32000, `SocialRows didn't answer (HTTP ${r.status}). Try again in a minute.`);
    if (m.method === "initialize" && d.result) agreed = d.result.protocolVersion;
    say(d);
  } catch (e) { if (asks) fail(m.id, -32000, e.name === "TimeoutError" ? "This took too long. Try again." : "No connection to SocialRows. Check your internet."); }
}

if (process.argv.includes("--version")) { console.log(me.version); process.exit(0); }
if (process.argv.includes("--help")) { console.log(`${me.description}\n\n${HELP}\nMore: ${me.homepage}`); process.exit(0); }
if (!key && !process.stdin.isTTY && process.argv[2] !== "install") console.error(`SocialRows: no key set, so only the list of tools works. ${HELP}`);
const [command, app] = process.argv.slice(2);
let turn = Promise.resolve();
if (command === "install") require("./install.js").install(app, me, known.example).catch(e => { console.error(`\n${e.message}\n`); process.exitCode = 1; });
else if (process.stdin.isTTY) console.error(`\nThis is a server for AI assistants. To set it up, run:\n\n  npx -y ${me.name} install claude\n\nAlso possible: codex, cursor, claude-desktop. Everything about it: ${me.homepage}\n`);
else createInterface({ input: process.stdin }).on("line", line => {
  if (!line.trim()) return;
  /* Only the greeting has to finish before the rest, everything else may run side by side. */
  if (line.includes('"initialize"')) turn = turn.then(() => pass(line)); else turn.then(() => pass(line));
});
