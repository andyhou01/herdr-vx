// Links in a file's source, for ⌘-click in the preview's Code and Edit views and for clicks in
// Rendered. Pure (no Herdr imports), so the tests load it directly.

// The link at column `col` of a source line: a Markdown [text](target) or <url>, or a bare URL.
export function linkAt(line, col) {
  const pats = [
    [/!?\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g, false],
    [/<((?:https?|mailto):[^>\s]+)>/gi, false],
    [/\b(?:https?:\/\/|mailto:)[^\s<>()"'`]+/gi, true],
  ];
  for (const [re, bare] of pats) {
    for (const m of line.matchAll(re)) {
      if (col < m.index || col > m.index + m[0].length) continue;
      const url = m[1] ?? m[0];
      return bare ? url.replace(/[.,;:!?*_~]+$/, "") : url;
    }
  }
  return null;
}

const normPath = (p) => {
  const out = [];
  for (const s of p.split("/")) {
    if (s === "..") out.pop();
    else if (s && s !== ".") out.push(s);
  }
  return `/${out.join("/")}`;
};

// Where a link in file `rel` of repo `root` goes: { web } for http(s) and mailto, { rel } for a
// file in the repo, { outside } for a path elsewhere; null for an anchor or any other scheme.
export function linkTarget(url, root, rel) {
  if (!url) return null;
  if (/^(https?|mailto):/i.test(url)) return { web: url };
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) && !/^file:/i.test(url)) return null;
  let p = url.replace(/^file:\/\//i, "").replace(/[?#].*$/, "");
  try {
    p = decodeURIComponent(p);
  } catch {}
  if (!p) return null;
  const dir = rel.includes("/") ? rel.slice(0, rel.lastIndexOf("/")) : "";
  const abs = normPath(p.startsWith("/") ? p : `${root}/${dir}/${p}`);
  return abs.startsWith(`${root}/`) ? { rel: abs.slice(root.length + 1) } : { outside: abs };
}
