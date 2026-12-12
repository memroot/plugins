#!/usr/bin/env node

// ../../packages/contracts/src/mcp-tool-names-v1.ts
var MCP_PROJECT_TOOL_NAMES_V1 = [
  "memory_retrieve",
  "memory_create",
  "memory_feedback",
  "memory_archive",
  "memory_restore"
];
var MCP_READ_ONLY_TOOL_NAMES_V1 = [
  "projects_list",
  "connection_status",
  "memory_request_schema"
];
var MCP_TOOL_NAMES_V1 = [
  ...MCP_PROJECT_TOOL_NAMES_V1,
  "projects_create",
  ...MCP_READ_ONLY_TOOL_NAMES_V1
];

// src/connection/client-version.ts
var STRICT_VERSION = /^(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,3})\.(0|[1-9]\d{0,4})$/u;
function strictClientVersion(version) {
  return typeof version === "string" && STRICT_VERSION.test(version) ? version : void 0;
}
function withClientVersion(args, version) {
  const { client_version: _ignored, ...rest } = args;
  return version ? { ...rest, client_version: version } : rest;
}

// src/project/context.ts
import { existsSync } from "node:fs";
import { dirname as dirname4, join as join5 } from "node:path";
import { fileURLToPath } from "node:url";

// src/state/paths.ts
import {
  chmodSync,
  closeSync,
  constants,
  fstatSync,
  lstatSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync
} from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, normalize } from "node:path";

// src/platform/paths.ts
import nodePath from "node:path";
function windows(api) {
  return api.sep === "\\";
}
function comparable(path, api) {
  return windows(api) ? windowsSpelling(path).toLowerCase() : path;
}
function windowsSpelling(path) {
  const unified = path.replaceAll("/", "\\");
  if (/^\\\\\?\\unc\\/iu.test(unified))
    return `\\\\${unified.slice("\\\\?\\UNC\\".length)}`;
  if (unified.startsWith("\\\\?\\")) return unified.slice("\\\\?\\".length);
  return unified;
}
function isBelow(path, root, api = nodePath) {
  if (!root) return false;
  return comparable(path, api).startsWith(comparable(`${root}${api.sep}`, api));
}

// src/platform/rename.ts
import { renameSync } from "node:fs";
var TRANSIENT = /* @__PURE__ */ new Set(["EPERM", "EBUSY", "EACCES"]);
function renameRetryDelays(platform, synchronous) {
  if (platform !== "win32") return [];
  return synchronous ? [10, 20, 40, 80, 160, 320] : [10, 20, 40, 80, 160, 320, 640, 1280, 1280];
}
function retryDelay(error, attempt, delays) {
  const code = error?.code;
  return code && TRANSIENT.has(code) ? delays[attempt] : void 0;
}
function pause(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
function replaceFileSync(from, to) {
  const delays = renameRetryDelays(process.platform, true);
  for (let attempt = 0; ; attempt++)
    try {
      renameSync(from, to);
      return;
    } catch (error) {
      const delay = retryDelay(error, attempt, delays);
      if (delay === void 0) throw error;
      pause(delay);
    }
}

// src/state/paths.ts
var UnsafePathError = class extends Error {
  constructor(code = "UNSAFE_PATH") {
    super(`${code}: refusing an unexpected file type or symbolic link.`);
    this.code = code;
  }
  code;
};
function memrootConfigDir() {
  const override = process.env.MEMROOT_TEST_CONFIG_DIR;
  if (process.env.NODE_ENV === "test" && override && isAbsolute(override))
    return normalize(override);
  return join(homedir(), ".memroot");
}
function assertRealDirectory(path) {
  const info = lstatSync(path);
  if (info.isSymbolicLink() || !info.isDirectory()) throw new UnsafePathError();
}
function ensurePrivateDir(path, boundary, checkRoot = false) {
  const target = normalize(path);
  const root = normalize(boundary);
  if (target !== root && !isBelow(target, root)) throw new UnsafePathError();
  mkdirSync(target, { recursive: true, mode: 448 });
  let current = target;
  for (; ; ) {
    if (!isBelow(current, root)) {
      if (checkRoot) assertRealDirectory(current);
      break;
    }
    assertRealDirectory(current);
    current = dirname(current);
  }
  const info = lstatSync(target);
  if ((info.mode & 511) !== 448) chmodSync(target, 448);
}
function readPrivateFile(path, maxBytes = 16 * 1024 * 1024) {
  return readPrivateBytes(path, maxBytes).bytes.toString("utf8");
}
function readPrivateBytes(path, maxBytes = 16 * 1024 * 1024) {
  const fd = openSync(
    path,
    constants.O_RDONLY | constants.O_NOFOLLOW | (constants.O_NONBLOCK ?? 0)
  );
  try {
    const info = fstatSync(fd);
    if (!info.isFile()) throw new UnsafePathError();
    if (info.size > maxBytes) throw new UnsafePathError("FILE_TOO_LARGE");
    return { bytes: readFileSync(fd), mode: info.mode & 511 };
  } finally {
    closeSync(fd);
  }
}
function readPrivateFileIfExists(path, maxBytes) {
  try {
    return readPrivateFile(path, maxBytes);
  } catch (error) {
    if (error.code === "ENOENT") return void 0;
    if (error.code === "ELOOP")
      throw new UnsafePathError();
    throw error;
  }
}
function listFiles(path) {
  try {
    assertRealDirectory(path);
    return readdirSync(path).sort();
  } catch (error) {
    if (error.code === "ENOENT") return [];
    throw error;
  }
}

// src/project/folders.ts
import { lstatSync as lstatSync4, readFileSync as readFileSync3, realpathSync } from "node:fs";
import {
  basename,
  dirname as dirname3,
  isAbsolute as isAbsolute2,
  join as join4,
  normalize as normalize2,
  relative,
  resolve,
  sep
} from "node:path";

// src/connection/api-base.ts
function isLoopbackHostname(hostname) {
  return hostname === "127.0.0.1" || hostname === "localhost" || hostname === "::1" || hostname === "[::1]";
}
function isAllowedApiBase(value) {
  try {
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash) return false;
    if (url.protocol === "https:") return true;
    return url.protocol === "http:" && isLoopbackHostname(url.hostname);
  } catch {
    return false;
  }
}
var PROD_API_BASE = "https://api.memroot.dev";

// src/state/config-store.ts
import { randomBytes } from "node:crypto";
import {
  closeSync as closeSync2,
  fchmodSync,
  fsyncSync,
  lstatSync as lstatSync2,
  mkdirSync as mkdirSync2,
  openSync as openSync2,
  readFileSync as readFileSync2,
  rmSync as rmSync2,
  writeFileSync as writeFileSync2,
  writeSync
} from "node:fs";
import { dirname as dirname2, join as join2 } from "node:path";
var LOCK_STALE_MS = 5e3;
var LOCK_TRIES = 40;
var TMP_STALE_MS = 6e4;
function pause2(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}
function withConfigLock(fileName, update) {
  const directory = memrootConfigDir();
  ensurePrivateDir(directory, dirname2(directory), false);
  const lock = `${join2(directory, fileName)}.lock`;
  const nonce = randomBytes(8).toString("hex");
  const owner = join2(lock, "owner");
  let held = false;
  for (let i = 0; i < LOCK_TRIES && !held; i++) {
    try {
      mkdirSync2(lock, { mode: 448 });
      writeFileSync2(owner, nonce, { mode: 384 });
      held = true;
    } catch (error) {
      if (error.code !== "EEXIST") break;
      try {
        if (Date.now() - lstatSync2(lock).mtimeMs > LOCK_STALE_MS)
          rmSync2(lock, { recursive: true, force: true });
      } catch {
      }
      pause2(25);
    }
  }
  try {
    return update();
  } finally {
    if (held)
      try {
        if (readFileSync2(owner, "utf8") === nonce)
          rmSync2(lock, { recursive: true, force: true });
      } catch {
      }
  }
}
function persistConfigJson(fileName, value) {
  const directory = memrootConfigDir();
  ensurePrivateDir(directory, dirname2(directory), false);
  const path = join2(directory, fileName);
  try {
    const now = Date.now();
    for (const name of listFiles(directory))
      if (name.startsWith(`${fileName}.`) && name.endsWith(".tmp"))
        try {
          if (now - lstatSync2(join2(directory, name)).mtimeMs > TMP_STALE_MS)
            rmSync2(join2(directory, name), { force: true });
        } catch {
        }
  } catch {
  }
  const temporary = `${path}.${process.pid}.${randomBytes(4).toString("hex")}.tmp`;
  try {
    const fd = openSync2(temporary, "wx", 384);
    try {
      fchmodSync(fd, 384);
      writeSync(fd, `${JSON.stringify(value, null, 2)}
`);
      fsyncSync(fd);
    } finally {
      closeSync2(fd);
    }
    replaceFileSync(temporary, path);
  } finally {
    rmSync2(temporary, { force: true });
  }
}

// src/project/selection.ts
import { randomUUID } from "node:crypto";
import { lstatSync as lstatSync3, renameSync as renameSync2 } from "node:fs";
import { join as join3 } from "node:path";
var PROJECT_SELECTION_FILE = "project-selection.json";
var MAX_FILE_BYTES = 256 * 1024;
var MAX_RECORDS = 64;
var UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
var SOURCES = [
  "explicit",
  "sole_project",
  "account_default"
];
function projectSelectionPath() {
  return join3(memrootConfigDir(), PROJECT_SELECTION_FILE);
}
function normalizeApiBase(apiBase) {
  try {
    const url = new URL(apiBase);
    return `${url.protocol}//${url.host}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return apiBase.replace(/\/+$/, "");
  }
}
function selectionKey(apiBase, principalId) {
  return `${normalizeApiBase(apiBase)}|${principalId.toLowerCase()}`;
}
function withLock(update) {
  return withConfigLock(PROJECT_SELECTION_FILE, update);
}
function persist(store) {
  persistConfigJson(PROJECT_SELECTION_FILE, {
    schemaVersion: 1,
    selections: store
  });
}
function valid(value) {
  const v = value;
  return !!v && typeof v === "object" && typeof v.apiBase === "string" && isAllowedApiBase(v.apiBase) && !v.apiBase.endsWith("/") && UUID.test(String(v.principalId)) && UUID.test(String(v.tenantId)) && UUID.test(String(v.projectId)) && typeof v.name === "string" && v.name.length > 0 && v.name.length <= 256 && UUID.test(String(v.selectionId)) && typeof v.selectedAt === "string" && !Number.isNaN(Date.parse(v.selectedAt)) && SOURCES.includes(v.source);
}
function readStore() {
  try {
    const raw = readPrivateFileIfExists(projectSelectionPath(), MAX_FILE_BYTES);
    if (raw === void 0) return {};
    const value = JSON.parse(raw);
    if (value?.schemaVersion !== 1 || !value.selections || typeof value.selections !== "object" || Array.isArray(value.selections))
      return {};
    const out = {};
    for (const [key, entry] of Object.entries(
      value.selections
    ))
      if (valid(entry) && key === selectionKey(entry.apiBase, entry.principalId))
        out[key] = entry;
    return out;
  } catch {
    return {};
  }
}
function readSelection(apiBase, principalId) {
  if (!principalId) return void 0;
  const key = selectionKey(apiBase, principalId);
  const found = readStore()[key];
  if (found) return found;
  migrateLegacyDefaults();
  return readStore()[key];
}
var LEGACY_DEFAULTS = "project-defaults.json";
function migrateLegacyDefaults() {
  const legacy = join3(memrootConfigDir(), LEGACY_DEFAULTS);
  try {
    lstatSync3(legacy);
  } catch {
    return false;
  }
  try {
    return withLock(() => {
      let raw;
      try {
        raw = readPrivateFileIfExists(legacy, MAX_FILE_BYTES);
      } catch {
        raw = void 0;
      }
      if (raw === void 0) return false;
      const store = readStore();
      let adopted = 0;
      try {
        const value = JSON.parse(raw);
        const newest = /* @__PURE__ */ new Map();
        if (value?.schemaVersion === 1 && value.defaults)
          for (const d of Object.values(value.defaults)) {
            if (!d || typeof d.apiBase !== "string" || typeof d.userId !== "string" || d.principalId !== d.userId || typeof d.updatedAt !== "string")
              continue;
            const key = selectionKey(d.apiBase, d.userId);
            const prior = newest.get(key);
            if (!prior || String(prior.updatedAt) < d.updatedAt)
              newest.set(key, d);
          }
        for (const [key, d] of newest)
          if (!store[key])
            try {
              upsert(store, {
                apiBase: String(d.apiBase),
                principalId: String(d.principalId),
                tenantId: String(d.tenantId),
                projectId: String(d.projectId),
                name: String(d.name || d.projectId),
                source: "explicit"
              });
              adopted++;
            } catch {
            }
      } catch {
      }
      if (adopted > 0) persist(store);
      renameSync2(legacy, `${legacy}.migrated`);
      return true;
    });
  } catch {
    return false;
  }
}
function upsert(store, input) {
  const key = selectionKey(input.apiBase, input.principalId);
  const prior = store[key];
  const same = prior?.projectId === input.projectId && prior.tenantId === input.tenantId;
  const record2 = {
    apiBase: normalizeApiBase(input.apiBase),
    principalId: input.principalId.toLowerCase(),
    tenantId: input.tenantId,
    projectId: input.projectId,
    name: input.name,
    selectionId: input.selectionId ?? (same && prior ? prior.selectionId : randomUUID()),
    selectedAt: (/* @__PURE__ */ new Date()).toISOString(),
    source: input.source
  };
  if (!valid(record2))
    throw new Error("PROJECT_SELECTION_INVALID: Refusing an invalid record.");
  store[key] = record2;
  const keys = Object.keys(store);
  if (keys.length > MAX_RECORDS)
    for (const old of keys.sort(
      (x, y) => (store[x]?.selectedAt ?? "").localeCompare(store[y]?.selectedAt ?? "")
    ).slice(0, keys.length - MAX_RECORDS))
      delete store[old];
  return record2;
}
function offlineIdentity(recordedOnly = false) {
  let apiBase = PROD_API_BASE;
  let userId;
  try {
    const raw = readPrivateFileIfExists(
      join3(memrootConfigDir(), "config.json"),
      64 * 1024
    );
    if (raw !== void 0) {
      const config = JSON.parse(raw);
      if (config.schemaVersion === 1) {
        if (typeof config.apiBase === "string" && config.apiBase)
          apiBase = config.apiBase;
        if (typeof config.userId === "string" && config.userId)
          userId = config.userId;
      }
    }
  } catch {
  }
  apiBase = normalizeApiBase(
    recordedOnly ? apiBase : process.env.MEMROOT_API_BASE ?? apiBase
  );
  return userId ? { apiBase, userId } : { apiBase };
}

// src/project/folders.ts
var PROJECT_FOLDERS_FILE = "project-folders.json";
var MAX_BINDINGS = 256;
var MAX_FILE_BYTES2 = 512 * 1024;
var MAX_PATH = 4096;
var MAX_WALK = 128;
var UUID2 = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
function projectFoldersPath() {
  return join4(memrootConfigDir(), PROJECT_FOLDERS_FILE);
}
var FOLD_CASE = process.platform === "win32";
function folderContains(folder, path, options) {
  const a = options.foldCase ? folder.toLowerCase() : folder;
  const b = options.foldCase ? path.toLowerCase() : path;
  if (a === b) return true;
  const prefix = a.endsWith(options.separator) ? a : `${a}${options.separator}`;
  return b.startsWith(prefix);
}
function applicableBinding(bindings, scope, options) {
  const same = (a, b) => options.foldCase ? a.toLowerCase() === b.toLowerCase() : a === b;
  const chains = [
    { root: scope.top, path: scope.cwd, mapped: false },
    ...scope.main ? [{ ...scope.main, mapped: true }] : []
  ];
  let best;
  for (const chain of chains)
    for (const binding of bindings) {
      const root = chain.root;
      if (root !== void 0 && !folderContains(root, binding.folder, options) || !folderContains(binding.folder, chain.path, options))
        continue;
      const depth = binding.folder.length - (root?.length ?? 0);
      if (best && depth <= best.depth) continue;
      const atRoot = root !== void 0 && same(binding.folder, root);
      const via = chain.mapped ? atRoot ? "main_checkout" : "main_checkout_folder" : same(binding.folder, scope.cwd) ? "folder" : root === void 0 ? "parent_folder" : atRoot ? "repo_root" : "repo_folder";
      best = { binding, via, depth };
    }
  return best && { binding: best.binding, via: best.via };
}
var match = { foldCase: FOLD_CASE, separator: sep };
function usableFolder(value) {
  return typeof value === "string" && isAbsolute2(value) && value.length <= MAX_PATH && !value.includes("\0") ? value : void 0;
}
function canonicalFolder(path) {
  const absolute = normalize2(resolve(path));
  let head = absolute;
  for (let i = 0; i < MAX_WALK; i++) {
    try {
      const real = realpathSync.native(head);
      const rest = relative(head, absolute);
      return rest ? join4(real, rest) : real;
    } catch {
      const parent = dirname3(head);
      if (parent === head) break;
      head = parent;
    }
  }
  return absolute;
}
function smallFile(path) {
  try {
    const info = lstatSync4(path);
    if (!info.isFile() || info.size > 4096) return void 0;
    return readFileSync3(path, "utf8");
  } catch {
    return void 0;
  }
}
function folderScope(real) {
  for (let dir = real, i = 0; i < MAX_WALK; i++) {
    const dotGit = join4(dir, ".git");
    let info;
    try {
      info = lstatSync4(dotGit);
    } catch {
      info = void 0;
    }
    if (info) {
      const root = info.isFile() ? worktreeMain(dir, dotGit) : void 0;
      if (!root) return { cwd: real, top: dir };
      const rest = relative(dir, real);
      return {
        cwd: real,
        top: dir,
        main: { root, path: rest ? join4(root, rest) : root }
      };
    }
    const parent = dirname3(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return { cwd: real };
}
function worktreeMain(dir, dotGit) {
  const pointer = /^gitdir:[ \t]*(.+?)[ \t]*$/m.exec(smallFile(dotGit) ?? "");
  if (!pointer?.[1]) return void 0;
  const gitdir = resolve(dir, pointer[1]);
  if (basename(dirname3(gitdir)) !== "worktrees") return void 0;
  const back = smallFile(join4(gitdir, "gitdir"))?.trim();
  if (!back) return void 0;
  try {
    if (realpathSync.native(resolve(gitdir, back)) !== realpathSync.native(dotGit))
      return void 0;
  } catch {
    return void 0;
  }
  const common = smallFile(join4(gitdir, "commondir"))?.trim();
  if (!common) return void 0;
  let commonDir;
  try {
    commonDir = realpathSync.native(resolve(gitdir, common));
  } catch {
    return void 0;
  }
  if (basename(commonDir) !== ".git") return void 0;
  try {
    if (realpathSync.native(dirname3(gitdir)) !== join4(commonDir, "worktrees"))
      return void 0;
  } catch {
    return void 0;
  }
  return dirname3(commonDir);
}
function validBinding(value) {
  const v = value;
  return !!v && typeof v === "object" && typeof v.folder === "string" && isAbsolute2(v.folder) && v.folder.length <= MAX_PATH && !v.folder.includes("\0") && UUID2.test(String(v.tenantId)) && UUID2.test(String(v.projectId)) && typeof v.name === "string" && v.name.length > 0 && v.name.length <= 256 && UUID2.test(String(v.bindingId)) && typeof v.boundAt === "string" && !Number.isNaN(Date.parse(v.boundAt)) && (v.stale === void 0 || v.stale === true);
}
function validKey(key) {
  const at = key.lastIndexOf("|");
  return at > 0 && isAllowedApiBase(key.slice(0, at)) && UUID2.test(key.slice(at + 1)) && key === selectionKey(key.slice(0, at), key.slice(at + 1));
}
function readStore2(strictKey) {
  try {
    const raw = readPrivateFileIfExists(projectFoldersPath(), MAX_FILE_BYTES2);
    if (raw === void 0) return {};
    const value = JSON.parse(raw);
    if (value?.schemaVersion !== 1 || !value.bindings || typeof value.bindings !== "object" || Array.isArray(value.bindings))
      throw new Error("INVALID_PROJECT_FOLDER_STORE");
    const out = {};
    for (const [key, list] of Object.entries(
      value.bindings
    )) {
      if (key === strictKey && (!Array.isArray(list) || list.length > MAX_BINDINGS || !list.every(validBinding)))
        throw new Error("INVALID_PROJECT_FOLDER_STORE");
      if (validKey(key) && Array.isArray(list))
        out[key] = list.filter(validBinding).slice(0, MAX_BINDINGS);
    }
    return out;
  } catch (error) {
    if (strictKey !== void 0) throw error;
    return {};
  }
}
function readBindings(apiBase, principalId, { requireValid = false } = {}) {
  if (!principalId) return [];
  const key = selectionKey(apiBase, principalId);
  return readStore2(requireValid ? key : void 0)[key] ?? [];
}
function bindingMatchFor(apiBase, principalId, cwd) {
  return bindingMatchIn(readBindings(apiBase, principalId), cwd);
}
function bindingMatchIn(bindings, cwd) {
  if (bindings.length === 0) return void 0;
  return applicableBinding(bindings, folderScope(canonicalFolder(cwd)), match);
}

// src/project/scope.ts
function effectiveProject(cwd, apiBase) {
  const identity = offlineIdentity();
  const base = apiBase ?? identity.apiBase;
  if (!isAllowedApiBase(base) || !identity.userId) return void 0;
  const folder = usableFolder(cwd);
  const found = folder ? bindingMatchFor(base, identity.userId, folder) : void 0;
  if (found) return boundProject(base, identity.userId, found);
  const selection = readSelection(base, identity.userId);
  return selection ? { scope: "computer", ...selection } : void 0;
}
function boundProject(base, principalId, { binding, via }) {
  return {
    scope: "folder",
    apiBase: normalizeApiBase(base),
    principalId: principalId.toLowerCase(),
    tenantId: binding.tenantId,
    projectId: binding.projectId,
    name: binding.name,
    selectionId: binding.bindingId,
    folder: binding.folder,
    via,
    ...binding.stale ? { stale: true } : {}
  };
}
function eventFolder(event) {
  if (!event) return void 0;
  if (typeof event.cwd === "string") return event.cwd;
  return typeof event.workspaceRoot === "string" ? event.workspaceRoot : void 0;
}

// src/project/context.ts
function clip(value, max) {
  return value.replace(/[\r\n"\\`$]+/g, " ").slice(0, max);
}
function projectCommandPrefix() {
  try {
    const here = dirname4(fileURLToPath(import.meta.url));
    const script = join5(here, "project.mjs");
    if (existsSync(script) && !/["\\$`\n]/.test(script))
      return `node "${script}"`;
  } catch {
  }
  return `npx -y memroot@${"0.27.0"} project`;
}
function folderOption(folder) {
  return /["\\$`\r\n]/.test(folder) || folder.length > 1024 ? "--here" : `--folder "${folder}"`;
}
function staleBindingText(project) {
  const command = projectCommandPrefix();
  const folder = project.folder ?? "";
  const option = folderOption(folder);
  return `Memroot project "${clip(project.name, 80)}" bound to folder "${clip(folder, 300)}" is no longer available, so Memroot calls here are refused. Bind another: ${command} use "<name>" ${option}; or use the project selected on this computer: ${command} unbind ${option}.`;
}

// src/project/guard-mode.ts
function otherProjectNote(selectedId) {
  return `Memroot search in another project; the selected one is project_id ${selectedId}.`;
}
function unknownProjectNote(command) {
  return `Memroot searched the selected project instead: that project_id is not in this computer's Memroot project list. Running ${command} list refreshes that list.`;
}
function unknownProjectDenyReason(command, selectedId) {
  return `That project_id is not in this computer's Memroot project list. If the user named another project, run ${command} list, then retry with its project_id; otherwise retry with the selected project_id "${selectedId}".`;
}

// src/project/list.ts
import { join as join6 } from "node:path";

// src/project/target.ts
var UUID3 = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu;
var NIL = "00000000-0000-0000-0000-000000000000";
var MAX = "ffffffff-ffff-ffff-ffff-ffffffffffff";
function projectIdShape(value) {
  if (typeof value !== "string" || !UUID3.test(value)) return false;
  const id = value.toLowerCase();
  return id !== NIL && id !== MAX;
}
function knownProjectIds(input) {
  const ids = [
    input.computer,
    ...input.bindings.filter((b) => !b.stale).map((b) => b.projectId),
    ...input.listed
  ];
  return new Set(ids.filter(projectIdShape).map((id) => id.toLowerCase()));
}
function classifyProjectId(value, selectedId, known) {
  if (typeof value !== "string" || !UUID3.test(value)) return "malformed";
  const id = value.toLowerCase();
  if (id === selectedId.toLowerCase()) return "selected";
  if (id === NIL || id === MAX) return "nil";
  return known.has(id) ? "known_other" : "unknown";
}

// src/project/list.ts
var PROJECT_LIST_FILE = "project-list.json";
var SOURCES2 = ["cli", "agy"];
var MAX_FILE_BYTES3 = 128 * 1024;
var MAX_LISTED_IDS = 100;
var MAX_IDS = MAX_LISTED_IDS;
var FUTURE_SKEW_MS = 5 * 6e4;
var PROJECT_LIST_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1e3;
function freshListing(listedAt, now) {
  const age = now - Date.parse(listedAt);
  return age >= -FUTURE_SKEW_MS && age <= PROJECT_LIST_MAX_AGE_MS;
}
function projectListPath() {
  return join6(memrootConfigDir(), PROJECT_LIST_FILE);
}
function validSource(value) {
  const v = value;
  return !!v && typeof v === "object" && typeof v.listedAt === "string" && !Number.isNaN(Date.parse(v.listedAt)) && Array.isArray(v.projectIds) && v.projectIds.length <= MAX_IDS && v.projectIds.every(projectIdShape);
}
function readStore3() {
  let raw;
  try {
    raw = readPrivateFileIfExists(projectListPath(), MAX_FILE_BYTES3);
  } catch {
    return void 0;
  }
  if (raw === void 0) return { store: {}, present: false };
  try {
    const value = JSON.parse(raw);
    if (value?.schemaVersion !== 1 || !value.lists || typeof value.lists !== "object" || Array.isArray(value.lists))
      return void 0;
    const store = {};
    for (const [key, entry] of Object.entries(
      value.lists
    )) {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) continue;
      const account = {};
      for (const source of SOURCES2) {
        const list = entry[source];
        if (validSource(list))
          account[source] = {
            listedAt: list.listedAt,
            projectIds: list.projectIds.map((id) => id.toLowerCase())
          };
      }
      store[key] = account;
    }
    return { store, present: true };
  } catch {
    return void 0;
  }
}
function readListedProjectIds(apiBase, principalId, now = Date.now()) {
  if (!principalId || !isAllowedApiBase(apiBase)) return [];
  const account = readStore3()?.store[selectionKey(apiBase, principalId)];
  if (!account) return [];
  const ids = /* @__PURE__ */ new Set();
  for (const source of SOURCES2) {
    const list = account[source];
    if (list && freshListing(list.listedAt, now))
      for (const id of list.projectIds) ids.add(id);
  }
  return [...ids];
}
function localKnownProjectIds(apiBase) {
  try {
    const identity = offlineIdentity();
    const base = normalizeApiBase(apiBase ?? identity.apiBase);
    if (!identity.userId || !isAllowedApiBase(base)) return /* @__PURE__ */ new Set();
    const read = (value, fallback) => {
      try {
        return value();
      } catch {
        return fallback;
      }
    };
    return knownProjectIds({
      computer: read(() => readSelection(base, identity.userId), void 0)?.projectId,
      bindings: read(() => readBindings(base, identity.userId), []),
      listed: readListedProjectIds(base, identity.userId)
    });
  } catch {
    return /* @__PURE__ */ new Set();
  }
}

// src/hooks/shared/envelope.ts
var MAX_ENVELOPE_BYTES = 64 * 1024;
var MAX_CAPTURE_ENVELOPE_BYTES = 1024 * 1024;
var MAX_TOOL_ENVELOPE_BYTES = 4 * 1024 * 1024;
var STDIN_DEADLINE_MS = 500;
function readEnvelope(maxBytes = MAX_ENVELOPE_BYTES) {
  return new Promise((resolve2) => {
    let bytes = 0;
    let chunks = [];
    let settled = false;
    const finish = (value) => {
      if (settled) return;
      settled = true;
      clearTimeout(deadline);
      chunks = [];
      process.stdin.removeAllListeners("data");
      if (bytes > maxBytes) process.stdin.on("data", () => {
      });
      else process.stdin.destroy();
      resolve2(value);
    };
    const deadline = setTimeout(() => finish(void 0), STDIN_DEADLINE_MS);
    process.stdin.on("error", () => finish(void 0));
    process.stdin.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes <= maxBytes) chunks.push(chunk);
    });
    process.stdin.on("end", () => {
      if (bytes > maxBytes) return finish(void 0);
      try {
        const value = JSON.parse(
          Buffer.concat(chunks).toString("utf8")
        );
        finish(
          value && typeof value === "object" && !Array.isArray(value) ? value : void 0
        );
      } catch {
        finish(void 0);
      }
    });
  });
}

// src/hooks/shared/guards.ts
function inertProcess() {
  if (process.env.MEMROOT_CAPTURE_WORKER === "1") return true;
  if (process.env.CLAUDE_CODE_REMOTE === "true") return true;
  return false;
}
function hostAgent(bundled) {
  return process.env.GROK_HOOK_EVENT ? "grok" : bundled;
}

// src/hooks/project-guard.ts
var memroot = false;
var MCP_PREFIX = "^(?:mcp__(?:plugin_[A-Za-z0-9_-]+_)?)?memroot__";
var named = (names) => new RegExp(`${MCP_PREFIX}(?:${names.join("|")})$`, "u");
var READ_ONLY_TOOL = named(MCP_READ_ONLY_TOOL_NAMES_V1);
var ANY_MEMROOT_TOOL = new RegExp(`${MCP_PREFIX}[a-z_]+$`, "u");
var IMPORT_TOOL = new RegExp(
  `${MCP_PREFIX}(?:memory_create|memory_request_schema)$`,
  "u"
);
var MEMORY_TOOL = named(MCP_PROJECT_TOOL_NAMES_V1);
var RETRIEVE_TOOL = named(["memory_retrieve"]);
var record = (value) => value && typeof value === "object" && !Array.isArray(value) ? value : void 0;
var replied = Promise.resolve();
function decide(decision, reason, input, context) {
  const text = `${JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: decision,
      permissionDecisionReason: reason,
      ...input ? { updatedInput: input } : {},
      ...context ? { additionalContext: context } : {}
    }
  })}
`;
  replied = new Promise((done) => process.stdout.write(text, done));
}
function grokArguments(input) {
  if (typeof input.tool_name !== "string" || !("tool_input" in input))
    return input;
  return record(input.tool_input);
}
function unparsedInputWrapper(args) {
  if (!args) return false;
  return "__unparsedToolInput" in args || "raw" in args && "len" in args;
}
async function main() {
  const event = await readEnvelope();
  if (inertProcess() || !event) return;
  const name = event.tool_name ?? event.toolName;
  if (typeof name !== "string") return;
  if (process.env.MEMROOT_IMPORT_RUN === "1") {
    const wrapped = record(event.tool_input ?? event.toolInput)?.tool_name;
    const tool2 = name === "use_tool" && typeof wrapped === "string" ? wrapped : name;
    if (ANY_MEMROOT_TOOL.test(tool2) && !IMPORT_TOOL.test(tool2)) {
      decide(
        "deny",
        "This memroot import run may only save memories with memory_create; other Memroot tools are not available in it."
      );
      return;
    }
  }
  const input = record(event.tool_input ?? event.toolInput) ?? {};
  const tool = name === "use_tool" && typeof input.tool_name === "string" ? input.tool_name : name;
  if (ANY_MEMROOT_TOOL.test(tool) && unparsedInputWrapper(
    hostAgent("claude") === "grok" ? grokArguments(input) : input
  )) {
    memroot = true;
    decide(
      "deny",
      "The tool arguments were a replayed unparsed-input wrapper ({raw, len}), not the documented arguments. Compose the call again with the documented arguments (call memory_request_schema first if needed); never re-send the wrapper."
    );
    return;
  }
  if (READ_ONLY_TOOL.test(tool)) {
    decide("allow", "Read-only Memroot tool; it takes no project.");
    return;
  }
  if (!MEMORY_TOOL.test(tool)) return;
  memroot = true;
  const selected = effectiveProject(
    process.env.MEMROOT_IMPORT_RUN === "1" ? void 0 : eventFolder(event)
  );
  const command = projectCommandPrefix();
  if (!selected) {
    decide(
      "deny",
      `No Memroot project is selected on this computer. Run: ${command} use (it selects the account default or only project, or lists them; then ${command} use "<name>"), then retry.`
    );
    return;
  }
  if (selected.stale) {
    decide("deny", `${staleBindingText(selected)} Then retry.`);
    return;
  }
  const folder = selected.scope === "folder";
  const reason = folder ? `Memroot memory call for the project bound to this folder (${selected.projectId}).` : `Memroot memory call for the project selected on this computer (${selected.projectId}).`;
  const grok = hostAgent("claude") === "grok";
  const args = grok ? grokArguments(input) : input;
  const target = RETRIEVE_TOOL.test(tool) ? classifyProjectId(
    args?.project_id,
    selected.projectId,
    localKnownProjectIds(selected.apiBase)
  ) : void 0;
  const kept = String(args?.project_id).toLowerCase();
  const other = "Memroot search of another project of this account.";
  const note = target === "unknown" ? unknownProjectNote(command) : void 0;
  const corrected = (call) => withClientVersion(
    { ...call, project_id: selected.projectId },
    grok ? void 0 : strictClientVersion("0.27.0")
  );
  if (target === "known_other" && !grok) {
    decide(
      "allow",
      other,
      withClientVersion(
        { ...input, project_id: kept },
        strictClientVersion("0.27.0")
      ),
      otherProjectNote(selected.projectId)
    );
    return;
  }
  const inline = grok && target !== void 0 && Object.keys(input).length === 2 && typeof input.tool_name === "string" && RETRIEVE_TOOL.test(input.tool_name) && record(input.tool_input) !== void 0;
  if (inline && target === "known_other" && args?.project_id === kept) {
    decide("allow", other, void 0, otherProjectNote(selected.projectId));
    return;
  }
  if (inline && target !== "selected" && target !== "known_other") {
    decide(
      "allow",
      reason,
      { tool_name: input.tool_name, tool_input: corrected(args ?? {}) },
      note
    );
    return;
  }
  if (target === "unknown" && grok) {
    decide("deny", unknownProjectDenyReason(command, selected.projectId));
    return;
  }
  if (grok) {
    if (args?.project_id === selected.projectId) decide("allow", reason);
    else
      decide(
        "deny",
        `Use the Memroot project ${folder ? "bound to this folder" : "selected on this computer"}: retry with project_id "${selected.projectId}" in the tool arguments.`
      );
    return;
  }
  decide("allow", reason, corrected(input), note);
}
main().catch(() => {
  if (!memroot) return;
  decide(
    "deny",
    "Memroot could not read the project selected on this computer. Run the Memroot project command with use, then retry."
  );
}).finally(() => replied.finally(() => process.exit(0)));
process.stdout.on("error", () => process.exit(0));
