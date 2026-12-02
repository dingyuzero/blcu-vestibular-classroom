const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const root = path.join(__dirname, ".."),
  dist = path.join(root, "dist");
let html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
html = html.replace(
  /<link\s+rel="stylesheet"\s+href="([^"?]+)[^"]*"\s*\/?>/g,
  (_, file) =>
    "<style>" + fs.readFileSync(path.join(dist, file), "utf8") + "</style>",
);
html = html.replace(
  /href="icon.svg"/,
  'href="data:image/svg+xml;base64,' +
    fs.readFileSync(path.join(dist, "icon.svg")).toString("base64") +
    '"',
);
html = html.replace(
  /<script defer src="([^"?]+)[^"]*"><\/script>/g,
  (_, file) =>
    "<script>" +
    fs
      .readFileSync(path.join(dist, file), "utf8")
      .replace(/<\/script/gi, "<\\/script") +
    "</script>",
);
const docs = Object.fromEntries(
  fs
    .readdirSync(path.join(dist, "docs"))
    .filter((n) => n.endsWith(".md"))
    .map((n) => [
      "docs/" + n,
      fs.readFileSync(path.join(dist, "docs", n), "utf8"),
    ]),
);
const embedded = `<script>const VEST_OFFLINE_DOCS=${JSON.stringify(docs).replace(/</g, "\\u003c")};document.addEventListener('click',e=>{const a=e.target.closest('a[href]');if(!a)return;const key=decodeURI(a.getAttribute('href'));if(!Object.hasOwn(VEST_OFFLINE_DOCS,key))return;e.preventDefault();const u=URL.createObjectURL(new Blob([VEST_OFFLINE_DOCS[key]],{type:'text/markdown;charset=utf-8'})),d=document.createElement('a');d.href=u;d.download=key.split('/').pop();d.click();setTimeout(()=>URL.revokeObjectURL(u),1000);});</script>`;
// Inline scripts must execute after the body exists, as deferred originals do.
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(
  (m) => m[0],
);
html = html.replace(/<script>[\s\S]*?<\/script>/g, "");
html = html.replace("</body>", embedded + scripts.join("\n") + "</body>");
for (const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))
  new vm.Script(m[1]);
assert.ok(!/<script[^>]+src=|<link[^>]+rel="stylesheet"/.test(html));
const target = path.resolve(
  process.argv[2] || path.join(root, "release", "眩晕与平衡障碍-单文件.html"),
);
fs.mkdirSync(path.dirname(target), { recursive: true });
fs.writeFileSync(target, html);
console.log(
  JSON.stringify({
    output: target,
    bytes: Buffer.byteLength(html),
    embeddedDocuments: Object.keys(docs).length,
    externalRuntimeReferences: 0,
  }),
);
