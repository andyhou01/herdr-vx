import { test } from "node:test";
import assert from "node:assert/strict";
import { scorePath, rankFiles } from "../shared/quickopen-core.js";
import { colorSlot, PALETTE } from "../shared/colors-core.js";
import { findNode, withContent } from "../shared/layout-core.js";
import { linkAt, linkTarget } from "../mods/vx-files/link-core.js";

test("go to file ranks name hits first", () => {
  const files = ["src/components/Card.tsx", "src/cardigan/util.ts", "docs/scorecard.md", "src/app/page.tsx", "README.md"].map((rel) => ({ root: "/w", rel }));
  assert.deepEqual(rankFiles(files, "card").map((f) => f.rel).slice(0, 3), ["src/components/Card.tsx", "docs/scorecard.md", "src/cardigan/util.ts"]);
  assert.equal(rankFiles(files, "scpg")[0].rel, "src/app/page.tsx"); // scattered: s…c…p…g
  assert.equal(scorePath("a/b.ts", "zz"), -1);
  assert.equal(rankFiles(files, "").length, 5);
});

test("repo colours are stable and in the palette", () => {
  assert.equal(colorSlot("acme-api"), colorSlot("acme-api"));
  assert.ok(PALETTE.includes(colorSlot("web")));
  assert.notEqual(new Set(["web", "api", "infra", "docs", "cli", "app"].map(colorSlot)).size, 1);
});

test("layout block content swap copies, never mutates", () => {
  const tree = { id: "root", type: "column", children: [{ id: "bottom", type: "column", children: [{ id: "term", type: "block", content: { mod: "vx-panel" } }] }] };
  const next = withContent(tree, "term", { terminal: "t7" });
  assert.deepEqual(findNode(next, "term").content, { terminal: "t7" });
  assert.deepEqual(findNode(tree, "term").content, { mod: "vx-panel" });
  assert.equal(withContent(tree, "nope", {}), null);
});

test("cmd-click: the link under the cursor in a source line", () => {
  const line = 'See [the paper](docs/paper.md#intro "t") and https://arxiv.org/abs/2411.1234. Or <https://x.dev/a?b=1>.';
  assert.equal(linkAt(line, line.indexOf("the paper")), "docs/paper.md#intro");
  assert.equal(linkAt(line, line.indexOf("arxiv")), "https://arxiv.org/abs/2411.1234");
  assert.equal(linkAt(line, line.indexOf("x.dev")), "https://x.dev/a?b=1");
  assert.equal(linkAt(line, 0), null);
});

test("cmd-click: web links, repo files, outside paths, and nothing else", () => {
  assert.deepEqual(linkTarget("https://github.com/x/y", "/repo", "docs/a.md"), { web: "https://github.com/x/y" });
  assert.deepEqual(linkTarget("../README.md#install", "/repo", "docs/a.md"), { rel: "README.md" });
  assert.deepEqual(linkTarget("./my%20notes.md", "/repo", "docs/a.md"), { rel: "docs/my notes.md" });
  assert.deepEqual(linkTarget("file:///repo/src/x.ts", "/repo", "a.md"), { rel: "src/x.ts" });
  assert.deepEqual(linkTarget("../../etc/hosts", "/repo", "docs/a.md"), { outside: "/etc/hosts" });
  assert.equal(linkTarget("#section", "/repo", "a.md"), null);
  assert.equal(linkTarget("javascript:alert(1)", "/repo", "a.md"), null);
});
