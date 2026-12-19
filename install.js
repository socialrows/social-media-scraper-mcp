/* npx -y <package> install claude: asks for the key, checks it and adds the server to an assistant.
   The key goes only to SocialRows and into that assistant's own settings. */
"use strict";
const { spawn, spawnSync } = require("node:child_process");
const { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } = require("node:fs");
const { homedir } = require("node:os");
const { dirname, join } = require("node:path");

const env = process.env, home = homedir(), win = process.platform === "win32", mac = process.platform === "darwin";
const KEYS = "https://socialrows.com/dashboard/api-keys";
const APPS = { claude: "Claude", "claude-desktop": "Claude desktop", codex: "Codex", cursor: "Cursor" };
const tell = t => process.stderr.write(t + "\n");
const folders = path => { try { return readdirSync(path); } catch { return []; } };

/* ---------- finding the assistants ---------- */

function run(program, args, options = {}) {
  const shell = win && /\.(cmd|bat)$/i.test(program);  // those only start through the shell, our arguments have no special characters
  return spawnSync(shell ? `"${program}" ${args.join(" ")}` : program, shell ? [] : args, { encoding: "utf8", windowsHide: true, timeout: 30000, shell, ...options });
}

function program(name) {
  const local = env.LOCALAPPDATA || join(home, "AppData", "Local"), found = [];
  const r = win ? run("where.exe", [name]) : { stdout: name };
  if (!r.error && !r.status) found.push(...(r.stdout || "").trim().split(/\r?\n/).filter(p => !win || /\.(exe|cmd|bat)$/i.test(p)));
  found.push(join(home, ".local", "bin", win ? `${name}.exe` : name));
  if (win && env.APPDATA) found.push(join(env.APPDATA, "npm", `${name}.cmd`));
  if (win && name === "codex") {  // the Codex app brings its own command, also without a terminal version
    const app = run("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", "(Get-AppxPackage -Name OpenAI.Codex).InstallLocation"]);
    if (!app.error && (app.stdout || "").trim()) found.push(join(app.stdout.trim(), "app", "resources", "codex.exe"));
    found.push(join(local, "Programs", "Codex", "resources", "codex.exe"));
  }
  if (mac && name === "codex") found.push("/Applications/Codex.app/Contents/Resources/codex");
  return found.find(p => { const v = run(p, ["--version"]); return !v.error && v.status === 0 && /\d+\.\d+/.test(v.stdout || ""); });
}

function desktop() {
  if (mac) return ["/Applications/Claude.app", join(home, "Applications", "Claude.app")].some(p => existsSync(p)) ? join(home, "Library", "Application Support", "Claude", "claude_desktop_config.json") : null;
  if (!win) return null;
  const local = env.LOCALAPPDATA || join(home, "AppData", "Local"), normal = join(env.APPDATA || join(home, "AppData", "Roaming"), "Claude", "claude_desktop_config.json");
  const store = folders(join(local, "Packages")).find(n => /^Claude_/i.test(n));  // the newer Windows version may keep its own copy of the file
  if (store) { const own = join(local, "Packages", store, "LocalCache", "Roaming", "Claude", "claude_desktop_config.json"); return existsSync(own) ? own : normal; }
  return [join(local, "AnthropicClaude", "claude.exe"), join(local, "Programs", "Claude", "Claude.exe")].some(p => existsSync(p)) ? normal : null;
}

/* Where to put the server: a program that adds it, or a settings file. */
function find(app) {
  if (app === "cursor") return existsSync(join(home, ".cursor")) ? { name: "Cursor", file: join(home, ".cursor", "mcp.json") } : null;
  if (app === "codex") { const p = program("codex"); return p ? { name: "Codex", program: p } : null; }
  const p = app === "claude" && program("claude"), file = !p && desktop();
  return p ? { name: "Claude Code", program: p } : file ? { name: "Claude desktop", file } : null;
}

/* ---------- adding the server ---------- */

function read(file) {
  let text;
  try { text = readFileSync(file, "utf8"); } catch (e) { if (e.code === "ENOENT") return {}; throw new Error(`Can't read ${file}. Nothing was changed.`); }
  let d;
  try { d = text.trim() ? JSON.parse(text.replace(/^\uFEFF/, "")) : {}; } catch { d = null; }
  const plain = x => x && typeof x === "object" && !Array.isArray(x);
  if (!plain(d) || d.mcpServers !== undefined && !plain(d.mcpServers)) throw new Error(`The settings in ${file} are damaged. Fix them first. Nothing was changed.`);
  return d;
}

function add(where, me, key) {
  const name = me.name.replace(/-mcp$/, ""), start = win ? ["cmd", "/c", "npx", "-y", me.name] : ["npx", "-y", me.name];
  if (where.file) {
    const d = read(where.file), next = `${where.file}.socialrows`;
    d.mcpServers = { ...d.mcpServers, [name]: { command: start[0], args: start.slice(1), env: { SOCIALROWS_API_KEY: key } } };
    mkdirSync(dirname(where.file), { recursive: true });
    writeFileSync(next, JSON.stringify(d, null, 2) + "\n", { mode: 0o600 });  // first a new file, then swap, so nothing is ever half written
    return renameSync(next, where.file);
  }
  const claude = where.name === "Claude Code", scope = claude ? ["--scope", "user"] : [];
  run(where.program, ["mcp", "remove", ...scope, name]);  // an older entry with the same name
  const r = run(where.program, ["mcp", "add", ...scope, name, "--env", `SOCIALROWS_API_KEY=${key}`, "--", ...start]);
  if (r.error || r.status !== 0) throw new Error(`${where.name} didn't accept the server. ${`${r.stderr || ""}${r.stdout || ""}`.replaceAll(key, "(your key)").trim().slice(0, 300)}`);
}

/* ---------- the key ---------- */

async function accepted(key, me) {
  let r;
  try {
    r = await fetch(env.SOCIALROWS_URL || me.socialrows.url, { method: "POST", signal: AbortSignal.timeout(20000), body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
      headers: { "Content-Type": "application/json", Accept: "application/json, text/event-stream", Authorization: `Bearer ${key}`, "User-Agent": `${me.name}/${me.version}` } });
  } catch { throw new Error("No connection to SocialRows. Check your internet and run this again."); }
  if (r.status === 401) return false;
  if (!r.ok) throw new Error("SocialRows couldn't check the key right now. Try again in a minute.");
  return true;
}

function open(url) {
  const [c, a] = win ? ["rundll32.exe", ["url.dll,FileProtocolHandler", url]] : mac ? ["open", [url]] : ["xdg-open", [url]];
  try { const p = spawn(c, a, { detached: true, stdio: "ignore" }); p.on("error", () => {}); p.unref(); } catch { /* the address is on the screen too */ }
}

function hidden(question) {
  const { stdin, stderr } = process;
  stderr.write(question);
  stdin.setRawMode?.(true); stdin.setEncoding("utf8"); stdin.resume();
  return new Promise((done, fail) => {
    let value = "";
    const end = error => { stdin.setRawMode?.(false); stdin.pause(); stdin.off("data", more); stderr.write("\n"); error ? fail(error) : done(value.trim()); };
    const more = text => {
      for (const c of text.replace(/\x1b\[20[01]~/g, "")) {
        if (c === "\r" || c === "\n") return end();
        if (c === "\x03") return end(new Error("Stopped. Nothing was changed."));
        if (c === "\x7f" || c === "\b") { if (value) { value = value.slice(0, -1); stderr.write("\b \b"); } } else if (c >= " ") { value += c; stderr.write("*"); }
      }
    };
    stdin.on("data", more);
  });
}

async function getKey(app, me) {
  const page = `${KEYS}?for=${app}`;
  const person = process.stdin.isTTY && process.stderr.isTTY;
  let key = (env.SOCIALROWS_API_KEY || "").trim();
  if (!key && !person) throw new Error(`No key. Get a free one at ${KEYS}, set it as SOCIALROWS_API_KEY and run this again.`);
  if (!key) {
    tell(`\nYou need a free SocialRows key. 100 requests are free, no card needed.\n\n  1. Log in or sign up in the browser window that opens now\n     ${page}\n  2. Click "Create key" and copy the key\n  3. Paste it here and press Enter\n`);
    open(page);
  }
  for (;;) {
    key = key || await hidden("Your key: ");
    if (/^sr_live_[\w-]{20,100}$/.test(key)) {
      tell("Checking your key...");
      if (await accepted(key, me)) return key;
    }
    if (!person) throw new Error(`SocialRows doesn't know this key. Get a new one at ${KEYS}.`);
    tell(key ? "That key doesn't work. It starts with sr_live_, please copy the whole key." : "Nothing pasted yet.");
    key = "";
  }
}

async function install(app, me, example) {
  if (!APPS[app]) throw new Error(`Which assistant? Run one of these:\n\n${Object.keys(APPS).map(a => `  npx -y ${me.name} install ${a}`).join("\n")}`);
  const where = find(app);
  if (!where) throw new Error(`${APPS[app]} wasn't found on this computer. Install it and open it once, then run this again.\nOr add it by hand: ${me.homepage}#connect`);
  if (where.file) read(where.file);  // better to find a damaged file before asking for a key
  tell(`Found ${where.name}.`);
  const key = await getKey(app, me);
  add(where, me, key);
  tell(`\nDone. ${where.name} can now use SocialRows.\n\n  1. ${where.file ? `Close ${where.name} completely and open it again` : `Start a new ${where.name} session`}\n  2. Ask it: "${example}"\n`);
}

module.exports = { install, hidden };
