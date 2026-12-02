const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm"),
  assert = require("node:assert/strict");
const root = path.join(__dirname, ".."),
  dist = path.join(root, "dist");
const html = fs.readFileSync(path.join(dist, "index.html"), "utf8");
let refs = 0;
for (const match of html.matchAll(/(?:src|href)="([^"#]+)"/g)) {
  const ref = match[1].split("?")[0];
  if (/^(https?:|data:)/.test(ref)) continue;
  assert.ok(fs.existsSync(path.join(dist, ref)), ref);
  refs++;
}
const files = [
  "physiology.js",
  "assessment.js",
  "diseases.js",
  "rehabilitation.js",
  "practice.js",
  "app.js",
];
for (const name of [...files, "classroom-core.js"])
  new vm.Script(fs.readFileSync(path.join(dist, name), "utf8"), {
    filename: name,
  });
const lessons = files
  .slice(0, -1)
  .flatMap((name) => require(path.join(dist, name)).lessons);
assert.equal(lessons.length, 28);
assert.equal(new Set(lessons.map((l) => l.id)).size, 28);
const docs = [
  "使用说明.md",
  "开发交接.md",
  "教学设计与大纲映射.md",
  "内容依据与模型说明.md",
];
for (const name of docs)
  assert.deepEqual(
    fs.readFileSync(path.join(root, "docs", name)),
    fs.readFileSync(path.join(dist, "docs", name)),
    name,
  );
for (const l of lessons) {
  assert.ok(l.question && l.takeaway && l.sources.length, l.id);
  assert.ok(l.presets.length >= 2, l.id);
  for (const s of l.sources) assert.ok(/^https:\/\//.test(s.url));
}
console.log(
  JSON.stringify({
    lessons: lessons.length,
    localReferences: refs,
    syntaxChecks: files.length + 1,
    documentCopies: docs.length,
  }),
);
