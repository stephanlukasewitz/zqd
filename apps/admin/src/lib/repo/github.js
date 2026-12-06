import "server-only";
import { cookies } from "next/headers";

// Inhalte über die GitHub-API lesen und schreiben.
// Änderungen landen als Commits auf dem Entwurfs-Branch; Vercel baut daraus eine Vorschau.
// Veröffentlichen = Entwurf in main übernehmen, danach wird der Entwurfs-Branch gelöscht.

const API = process.env.GITHUB_API_URL || "https://api.github.com";

function cfg() {
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO;
  if (!token || !repo) throw new Error("GITHUB_TOKEN oder GITHUB_REPO fehlt.");
  return { token, repo, base: process.env.GITHUB_BASE || "main", draft: process.env.GITHUB_DRAFT || "entwurf" };
}

class GitHubError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function gh(path, { method = "GET", body, raw = false, cache = "no-store" } = {}) {
  const { token, repo } = cfg();
  const res = await fetch(`${API}/repos/${repo}${path}`, {
    method,
    cache,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: raw ? "application/vnd.github.raw" : "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  if (!res.ok) {
    let msg = res.statusText;
    try {
      msg = (await res.json()).message || msg;
    } catch {}
    throw new GitHubError(res.status, `GitHub ${res.status}: ${msg}`);
  }
  return raw ? Buffer.from(await res.arrayBuffer()) : res.json();
}

async function refSha(branch) {
  try {
    const r = await gh(`/git/ref/heads/${encodeURIComponent(branch)}`);
    return r.object.sha;
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

// Branch löschen; schon gelöscht (z. B. in einem anderen Tab) ist kein Fehler
async function deleteRef(branch) {
  try {
    await gh(`/git/refs/heads/${encodeURIComponent(branch)}`, { method: "DELETE" });
  } catch (e) {
    if (e.status !== 404 && e.status !== 422) throw e;
  }
}

// Dateibaum eines Commits (unveränderlich → zwischenspeicherbar)
const treeCache = new Map();
async function treeOf(commitSha) {
  if (treeCache.has(commitSha)) return treeCache.get(commitSha);
  const c = await gh(`/git/commits/${commitSha}`, { cache: "force-cache" });
  const t = await gh(`/git/trees/${c.tree.sha}?recursive=1`, { cache: "force-cache" });
  if (t.truncated) throw new Error("Dateibaum zu groß für die GitHub-API.");
  const map = new Map(t.tree.filter((x) => x.type === "blob").map((x) => [x.path, x.sha]));
  const out = { treeSha: c.tree.sha, files: map };
  if (treeCache.size > 50) treeCache.clear();
  treeCache.set(commitSha, out);
  return out;
}

async function blob(sha) {
  return gh(`/git/blobs/${sha}`, { raw: true, cache: sha ? "force-cache" : "no-store" });
}

// Stand der Vercel-Vorschau aus dem Commit-Status („Vercel – <projekt>“).
// Link: feste Branch-Adresse <projekt>-git-<branch>-<team>.vercel.app (zeigt immer auf den neuesten Stand).
async function vercelStatus(sha, project) {
  const list = await gh(`/commits/${sha}/statuses?per_page=100`);
  // Neueste zuerst; Projekt anhand der Adresse vercel.com/<team>/<projekt>/… erkennen
  return list.find((x) => x.context?.startsWith("Vercel") && x.target_url?.split("/")[4] === project) || null;
}

async function previewOf(sha, branch, project) {
  const st = await vercelStatus(sha, project);
  if (!st) return { state: "queued", url: null };
  const team = st.target_url?.match(/vercel\.com\/([^/]+)\//)?.[1];
  const slug = branch.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const host = `${project}-git-${slug}-${team}`;
  const url = process.env.PREVIEW_URL || (team && host.length <= 63 ? `https://${host}.vercel.app` : st.target_url);
  return { state: st.state, url, details: st.target_url };
}

// GitHub liefert direkt nach einem Schreibzugriff beim Lesen manchmal noch kurz den alten Stand.
// Deshalb merkt sich das Dashboard nach jedem Speichern/Veröffentlichen/Verwerfen den neuen Stand
// für kurze Zeit in einem Cookie und bevorzugt ihn beim Lesen.
const REFS_COOKIE = "zqd_refs";
const REFS_TTL = 120 * 1000;

async function readOverrides() {
  try {
    const raw = (await cookies()).get(REFS_COOKIE)?.value;
    if (!raw) return {};
    const o = JSON.parse(Buffer.from(raw, "base64url").toString());
    return Date.now() - o.t < REFS_TTL ? o.refs || {} : {};
  } catch {
    return {};
  }
}

async function writeOverrides(refs) {
  try {
    const value = Buffer.from(JSON.stringify({ t: Date.now(), refs })).toString("base64url");
    (await cookies()).set(REFS_COOKIE, value, { httpOnly: true, sameSite: "lax", path: "/", maxAge: REFS_TTL / 1000, secure: process.env.NODE_ENV === "production" });
  } catch {
    // Nur in Server-Aktionen/Routen möglich – sonst ohne Merkhilfe weiter
  }
}

// draftBranch: Entwurfs-Branch der jeweiligen Website (siehe lib/sites.js)
export function createGitHubRepo(draftBranch) {
  const { base, draft: fallback } = cfg();
  const draft = draftBranch || fallback;
  let headPromise = null;
  let overrides = null;

  // Stand eines Branches; frisch geschriebene Stände (Cookie) haben Vorrang vor evtl. veraltetem GitHub-Stand
  async function ref(branch) {
    overrides ??= readOverrides();
    const o = await overrides;
    if (branch in o) return o[branch];
    return refSha(branch);
  }
  async function remember(refs) {
    const o = { ...(await (overrides ??= readOverrides())), ...refs };
    overrides = Promise.resolve(o);
    headPromise = null;
    await writeOverrides(o);
  }

  // Stand, aus dem gelesen wird: Entwurf, sonst main. Einmal je Anfrage ermittelt.
  function head() {
    headPromise ??= (async () => {
      const d = await ref(draft);
      return d ? { sha: d, branch: draft } : { sha: await ref(base), branch: base };
    })();
    return headPromise;
  }

  return {
    mode: "github",

    async read(path) {
      const { sha } = await head();
      const { files } = await treeOf(sha);
      const b = files.get(path);
      return b ? { data: await blob(b), version: b } : null;
    },

    // Datei direkt aus main lesen (für Inhalte, die ohne Entwurf live gehen, z. B. Rechtstexte)
    async readLive(path) {
      const { files } = await treeOf(await ref(base));
      const b = files.get(path);
      return b ? { data: await blob(b), version: b } : null;
    },

    // Änderungen direkt in main schreiben – ohne Entwurf und Vorschau. Vercel baut daraus sofort
    // die Live-Seiten neu. Nur für Inhalte, die bewusst sofort gelten sollen (Rechtstexte).
    async commitLive(changes, message) {
      if (!changes.length) return null;
      const baseSha = await ref(base);
      const { treeSha, files } = await treeOf(baseSha);
      const tree = [];
      for (const ch of changes) {
        const buf = Buffer.isBuffer(ch.content) ? ch.content : Buffer.from(ch.content, "utf8");
        const sha = await this.createBlob(buf);
        if (files.get(ch.path) !== sha) tree.push({ path: ch.path, mode: "100644", type: "blob", sha });
      }
      if (!tree.length) return null;
      const newTree = await gh(`/git/trees`, { method: "POST", body: { base_tree: treeSha, tree } });
      const commit = await gh(`/git/commits`, { method: "POST", body: { message, tree: newTree.sha, parents: [baseSha] } });
      try {
        // kein force: hat sich main inzwischen bewegt, schlägt das fehl statt etwas zu überschreiben
        await gh(`/git/refs/heads/${encodeURIComponent(base)}`, { method: "PATCH", body: { sha: commit.sha } });
      } catch (e) {
        if (e.status === 422) throw new Error("Die Live-Seite wurde gerade anderweitig geändert. Bitte noch einmal speichern.");
        throw e;
      }
      await remember({ [base]: commit.sha });
      return commit.sha;
    },

    // Gibt es die Datei schon auf der Live-Seite (main)?
    async existsLive(path) {
      const { files } = await treeOf(await ref(base));
      return files.has(path);
    },

    async list(dir) {
      const { sha } = await head();
      const { files } = await treeOf(sha);
      const prefix = dir.replace(/\/?$/, "/");
      return [...files.keys()].filter((p) => p.startsWith(prefix));
    },

    async createBlob(buffer) {
      const r = await gh(`/git/blobs`, { method: "POST", body: { content: buffer.toString("base64"), encoding: "base64" } });
      return r.sha;
    },

    // changes: [{ path, content: string|Buffer } | { path, blob: sha } | { path, delete: true }]
    async commit(changes, message) {
      if (!changes.length) return null;
      const baseSha = await ref(base);
      let draftSha = await ref(draft);
      if (!draftSha) {
        await gh(`/git/refs`, { method: "POST", body: { ref: `refs/heads/${draft}`, sha: baseSha } });
        draftSha = baseSha;
      } else {
        // Neuere Stände von main (z. B. Code-Änderungen) in den Entwurf übernehmen
        const cmp = await gh(`/compare/${encodeURIComponent(draft)}...${encodeURIComponent(base)}`);
        if (cmp.ahead_by > 0) {
          try {
            const m = await gh(`/merges`, {
              method: "POST",
              body: { base: draft, head: base, commit_message: `Aktuellen Stand von ${base} übernommen` },
            });
            if (m) draftSha = m.sha;
          } catch (e) {
            if (e.status === 409) throw new Error("Der Entwurf lässt sich nicht automatisch mit dem aktuellen Stand zusammenführen.");
            throw e;
          }
        }
      }
      const { treeSha, files } = await treeOf(draftSha);
      const tree = [];
      for (const ch of changes) {
        if (ch.delete) {
          if (files.has(ch.path)) tree.push({ path: ch.path, mode: "100644", type: "blob", sha: null });
          continue;
        }
        let sha = ch.blob;
        if (!sha) {
          const buf = Buffer.isBuffer(ch.content) ? ch.content : Buffer.from(ch.content, "utf8");
          sha = await this.createBlob(buf);
        }
        if (files.get(ch.path) !== sha) tree.push({ path: ch.path, mode: "100644", type: "blob", sha });
      }
      if (!tree.length) return null;
      const newTree = await gh(`/git/trees`, { method: "POST", body: { base_tree: treeSha, tree } });
      const commit = await gh(`/git/commits`, {
        method: "POST",
        body: { message, tree: newTree.sha, parents: [draftSha] },
      });
      await gh(`/git/refs/heads/${encodeURIComponent(draft)}`, { method: "PATCH", body: { sha: commit.sha } });
      await remember({ [draft]: commit.sha });
      return commit.sha;
    },

    async status(site) {
      const d = await ref(draft);
      if (!d) {
        // Kein Entwurf: Stand des Live-Builds nach dem letzten Veröffentlichen
        let live = null;
        if (site?.vercelProject) {
          const b = await ref(base);
          const st = await vercelStatus(b, site.vercelProject).catch(() => null);
          live = st ? { state: st.state, details: st.target_url } : null;
        }
        return { mode: "github", draft: false, files: [], live };
      }
      const cmp = await gh(`/compare/${await ref(base)}...${d}`);
      const files = (cmp.files || []).map((f) => f.filename);
      let preview = null;
      if (site?.vercelProject) preview = await previewOf(d, draft, site.vercelProject).catch(() => ({ state: "unknown", url: null }));
      return { mode: "github", draft: true, sha: d, ahead: cmp.ahead_by, files, preview };
    },

    async publish(message) {
      const d = await ref(draft);
      if (!d) return false;
      let merged = null;
      try {
        merged = await gh(`/merges`, { method: "POST", body: { base, head: d, commit_message: message } });
      } catch (e) {
        if (e.status === 409) throw new Error("Beim Veröffentlichen gab es einen Konflikt. Gib bitte Bescheid, dann wird es im Code gelöst.");
        throw e;
      }
      await deleteRef(draft);
      await remember({ [draft]: null, [base]: merged?.sha || (await refSha(base)) });
      return true;
    },

    async discard() {
      await deleteRef(draft);
      await remember({ [draft]: null });
      return true;
    },
  };
}
