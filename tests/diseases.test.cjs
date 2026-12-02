const test = require("node:test");
const assert = require("node:assert/strict");
const { lessons, models } = require("../dist/diseases.js");
const defaults = (l) =>
  Object.fromEntries(l.controls.map((c) => [c.id, c.value]));

test("persistent and atypical records start with zero response and matching feedback", () => {
  const lesson = lessons.find((l) => l.id === "patterns");
  for (const pattern of ["persistent", "atypical"]) {
    assert.equal(models.envelope(pattern, 0), 0);
    const result = lesson.render({ ...defaults(lesson), pattern, seconds: 0 });
    assert.match(result.feedback, /尚未开始/);
    assert.doesNotMatch(result.feedback, /仍有持续反应/);
    assert.match(
      lesson.render({ ...defaults(lesson), pattern, seconds: 5 }).feedback,
      /仍有持续反应/,
    );
  }
});

test("all six disease lessons render finite meaningful comparisons", () => {
  assert.deepEqual(
    lessons.map((l) => l.id),
    ["bppv", "patterns", "duration", "migraine", "acute", "pppd"],
  );
  for (const l of lessons) {
    assert.equal(l.chapter, "conditions");
    assert.ok(l.question && l.lead && l.takeaway && l.sources.length);
    const outputs = [
      defaults(l),
      ...l.presets.map((p) => ({ ...defaults(l), ...p.values })),
    ].map((s) => l.render(s));
    for (const o of outputs) {
      assert.match(o.svg, /viewBox="0 0 900 460"/);
      assert.doesNotMatch(o.svg, /NaN|Infinity|undefined/);
      assert.ok(o.feedback.length > 30);
      assert.equal(o.metrics.length, 2);
    }
    assert.ok(new Set(outputs.map((o) => o.svg)).size >= 3, l.id);
    assert.ok(new Set(outputs.map((o) => o.feedback)).size >= 3, l.id);
  }
});

test("particle settling lowers gravitational potential and settles rather than moving forever", () => {
  for (const tilt of [-90, -45, 0, 45, 90]) {
    let prevY = -Infinity;
    for (const t of [0, 1, 3, 6, 12]) {
      const m = models.particle(tilt, t),
        yy = Math.sin(m.worldAngle);
      assert.ok(yy >= prevY - 1e-10, `${tilt} deg at ${t}s must move downward`);
      prevY = yy;
      assert.ok(Math.abs(m.deflection) <= 1);
    }
    assert.ok(Math.abs(models.particle(tilt, 12).speed) < 0.01);
    assert.equal(models.particle(tilt, 4, false).deflection, 0);
  }
});

test("BPPV canal frame rotates with the utricle while gravity stays down and point history is labelled", () => {
  const lesson = lessons.find((l) => l.id === "bppv");
  for (const tilt of [-90, -45, 0, 45, 90]) {
    const frame = models.canalFrame(tilt);
    const [rx, ry] = frame.reference;
    assert.ok(Math.abs(Math.hypot(rx - 240, ry - 240) - 135) < 1e-10);
    const [ux, uy] = frame.utricle;
    assert.ok(
      Math.abs(Math.hypot(ux - 240, uy - 240) - Math.hypot(-90, 95)) < 1e-10,
    );
    assert.ok(ux - 40 > 0 && ux + 40 < 450 && uy - 40 > 70 && uy + 40 < 413);
    const rendered = lesson.render({ ...defaults(lesson), tilt, time: 12 }).svg;
    assert.match(rendered, /空心：起点/);
    assert.match(rendered, /实心：当前/);
    assert.match(rendered, /x1="425" y1="130" x2="425" y2="255"/);
    assert.match(rendered, new RegExp('data-canal-frame="' + tilt + '"'));
  }
  assert.ok(Math.abs(models.canalFrame(-90).reference[0] - 105) < 1e-10);
  assert.ok(Math.abs(models.canalFrame(90).reference[0] - 375) < 1e-10);
});

test("positional traces distinguish latency, transient decay, repeated attenuation and sustained response", () => {
  assert.equal(models.envelope("posterior", 2, 1), 0);
  assert.ok(
    models.envelope("posterior", 9, 1) > models.envelope("posterior", 4, 1),
  );
  assert.ok(models.envelope("posterior", 60, 1) < 0.1);
  assert.ok(
    models.envelope("posterior", 9, 3) < models.envelope("posterior", 9, 1),
  );
  assert.ok(models.envelope("persistent", 60, 1) > 15);
  assert.equal(
    models.envelope("persistent", 60, 1),
    models.envelope("persistent", 60, 3),
  );
});

test("VM and definite Meniere duration criteria include endpoints with distinct thresholds", () => {
  const base = {
    minutes: 60,
    episodes: 5,
    history: "yes",
    features: "yes",
    ear: "both",
    review: "done",
  };
  for (const [minutes, vm, md] of [
    [2, false, false],
    [5, true, false],
    [20, true, true],
    [720, true, true],
    [721, true, false],
    [4320, true, false],
    [4321, false, false],
  ]) {
    const r = models.comparison({ ...base, minutes });
    assert.equal(r.vm[1], vm);
    assert.equal(r.md[1], md);
  }
  let r = models.comparison({ ...base, episodes: 2 });
  assert.equal(r.vm[0], false);
  assert.equal(r.md[0], true);
  r = models.comparison({ ...base, ear: "aural" });
  assert.equal(r.md[2], false);
  assert.equal(r.md[3], true);
  r = models.comparison({ ...base, review: "pending" });
  assert.equal(r.vm.at(-1), false);
  assert.equal(r.md.at(-1), false);
});

test("acute pathways require correct context and trained examiner while prioritising urgent evidence", () => {
  const base = {
    course: "continuous",
    nystagmus: "unidirectional",
    training: "yes",
    hit: "abnormal",
    skew: "no",
    gait: "supported",
    neuro: "no",
  };
  assert.equal(models.acuteDecision(base).branch, "peripheral-pattern");
  assert.equal(
    models.acuteDecision({ ...base, training: "no" }).branch,
    "trained",
  );
  assert.equal(
    models.acuteDecision({
      ...base,
      course: "brief",
      nystagmus: "absent",
      hit: "normal",
    }).branch,
    "history",
  );
  for (const change of [
    { neuro: "yes" },
    { gait: "unable" },
    { nystagmus: "changing" },
    { skew: "yes" },
    { hit: "normal" },
  ]) {
    assert.equal(models.acuteDecision({ ...base, ...change }).branch, "urgent");
  }
  assert.equal(
    models.acuteDecision({ ...base, course: "brief", neuro: "yes" }).branch,
    "urgent",
  );
});

test("PPPD needs a chronic most-days pattern and asks all three aggravating factors", () => {
  const base = {
    months: 3,
    days: "most",
    upright: "yes",
    motion: "yes",
    visual: "yes",
    impact: "yes",
  };
  assert.deepEqual(models.pppdEvidence(base), {
    duration: true,
    pattern: true,
    impact: true,
    aggravation: true,
  });
  assert.equal(models.pppdEvidence({ ...base, months: 2 }).duration, false);
  assert.equal(
    models.pppdEvidence({ ...base, days: "occasional" }).pattern,
    false,
  );
  assert.equal(
    models.pppdEvidence({ ...base, motion: "no" }).aggravation,
    false,
  );
});

test("all select choices and range endpoints have finite disease views", () => {
  for (const l of lessons)
    for (const c of l.controls) {
      const values =
        c.type === "select" ? c.options.map((o) => o.value) : [c.min, c.max];
      for (const value of values) {
        const o = l.render({ ...defaults(l), [c.id]: value });
        assert.doesNotMatch(o.svg, /NaN|Infinity|undefined/);
        assert.ok(o.feedback);
      }
    }
});
