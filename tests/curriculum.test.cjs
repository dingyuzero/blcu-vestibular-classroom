const test = require("node:test"),
  assert = require("node:assert/strict");
const lessons = [
  "physiology",
  "assessment",
  "diseases",
  "rehabilitation",
  "practice",
].flatMap((n) => require("../dist/" + n + ".js").lessons);
test("all 28 lessons expose complete comparisons and finite renderings for presets and controls", () => {
  assert.equal(lessons.length, 28);
  assert.equal(new Set(lessons.map((l) => l.id)).size, 28);
  for (const l of lessons) {
    const defaults = Object.fromEntries(l.controls.map((c) => [c.id, c.value]));
    const variants = [
      defaults,
      ...l.presets.map((p) => ({ ...defaults, ...p.values })),
    ];
    for (const c of l.controls)
      for (const v of c.type === "range"
        ? [c.min, c.max]
        : c.options.map((o) => o.value))
        variants.push({ ...defaults, [c.id]: v });
    for (const s of variants) {
      const r = l.render(s);
      assert.ok(r.feedback && r.svg && r.metrics, l.id);
      assert.match(r.svg, /viewBox=["']0 0 900 460["']/);
      assert.doesNotMatch(r.svg, /NaN|Infinity|undefined/, l.id);
      assert.ok(r.svg.includes("</svg>"));
    }
  }
});
test("combined control extremes remain interpretable across all 1132 combinations", () => {
  let count = 0;
  for (const l of lessons) {
    let states = [{}];
    for (const c of l.controls) {
      const values =
        c.type === "range" ? [c.min, c.max] : c.options.map((o) => o.value);
      states = states.flatMap((s) => values.map((v) => ({ ...s, [c.id]: v })));
    }
    for (const state of states) {
      const r = l.render(state);
      count++;
      assert.ok(r.svg && r.feedback, l.id);
      assert.doesNotMatch(
        r.svg + r.feedback + JSON.stringify(r.metrics),
        /NaN|Infinity|undefined/,
        l.id + JSON.stringify(state),
      );
      assert.ok(Array.isArray(r.metrics), l.id);
    }
  }
  assert.equal(count, 1132);
});
