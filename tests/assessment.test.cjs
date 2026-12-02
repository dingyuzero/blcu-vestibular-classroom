const test = require("node:test");
const assert = require("node:assert/strict");
const A = require("../dist/assessment.js");
const defaults = (l) =>
  Object.fromEntries(l.controls.map((c) => [c.id, c.value]));
test("all six assessment lessons and every comparison render a finite labelled diagram and current explanation", () => {
  assert.equal(A.lessons.length, 6);
  for (const l of A.lessons) {
    assert.ok(l.question && l.lead && l.takeaway && l.sources.length);
    for (const p of [{ values: {} }, ...l.presets]) {
      const r = l.render({ ...defaults(l), ...p.values });
      assert.match(r.svg, /<svg[^>]*viewBox="0 0 900 460"/);
      assert.match(r.svg, /<title>/);
      assert.doesNotMatch(r.svg, /NaN|Infinity|undefined/);
      assert.ok(r.feedback.length > 15, l.id);
      assert.ok(r.metrics.length >= 2);
    }
  }
});
test("timing classification does not turn worsening of continuous dizziness into a new triggered episode", () => {
  assert.equal(
    A.historyModel({
      pattern: "continuous",
      trigger: "worsens",
      duration: "days",
    }).kind,
    "持续性症状",
  );
  assert.equal(
    A.historyModel({
      pattern: "continuous",
      trigger: "starts",
      duration: "days",
    }).kind,
    "持续性症状",
  );
  assert.equal(
    A.historyModel({
      pattern: "episodic",
      trigger: "starts",
      duration: "seconds",
    }).kind,
    "触发性发作",
  );
  assert.equal(
    A.historyModel({
      pattern: "episodic",
      trigger: "worsens",
      duration: "hours",
    }).kind,
    "自发性发作",
  );
});
test("caloric grouping distinguishes unilateral weakness from directional preponderance with independent arithmetic", () => {
  let r = A.caloricModel({ rw: 30, rc: 30, lw: 10, lc: 10 });
  assert.equal(r.uw, 50);
  assert.equal(r.dp, 0);
  r = A.caloricModel({ rw: 30, rc: 10, lw: 10, lc: 30 });
  assert.equal(r.uw, 0);
  assert.equal(r.dp, 50);
  r = A.caloricModel({ rw: 10, rc: 10, lw: 30, lc: 30 });
  assert.equal(r.uw, -50);
  assert.equal(r.dp, 0);
  r = A.caloricModel({ rw: 10, rc: 30, lw: 30, lc: 10 });
  assert.equal(r.uw, 0);
  assert.equal(r.dp, -50);
  r = A.caloricModel({ rw: 0, rc: 0, lw: 0, lc: 0 });
  assert.equal(r.uw, null);
  assert.equal(r.dp, null);
  for (const values of [
    [25, 15, 18, 12],
    [60, 0, 0, 0],
    [0, 0, 60, 0],
  ]) {
    const [rw, rc, lw, lc] = values;
    r = A.caloricModel({ rw, rc, lw, lc });
    assert.equal(r.right + r.left, r.total);
    assert.equal(r.rightBeating + r.leftBeating, r.total);
    assert.ok(Math.abs(r.uw) <= 100 && Math.abs(r.dp) <= 100);
  }
});
test("vHIT smooth response retains its true gain while changing saccade timing and artifact changes recorded trace", () => {
  const clean = A.hitModel({ gain: 0.5, saccade: 175, artifact: "clean" }),
    bad = A.hitModel({ gain: 0.5, saccade: 175, artifact: "slip" });
  assert.equal(clean.smooth(75) / clean.head(75), 0.5);
  assert.equal(clean.smooth(75), bad.smooth(75));
  assert.notEqual(clean.recorded(43), bad.recorded(43));
  const ideal = A.hitModel({ gain: 1, saccade: 175, artifact: "clean" });
  for (const t of [0, 50, 75, 100, 175, 250])
    assert.equal(ideal.head(t), ideal.recorded(t));
  const early = A.hitModel({ gain: 0.5, saccade: 85, artifact: "clean" });
  assert.ok(early.catchup(85) > clean.catchup(85));
  assert.ok(clean.catchup(175) > early.catchup(175));
});
test("simulated vHIT compensatory saccade restores the missing integrated eye rotation", () => {
  const r = A.hitModel({ gain: 0.5, saccade: 175, artifact: "clean" });
  let headAngle = 0,
    eyeAngle = 0;
  for (let i = 0; i <= 30000; i++) {
    const t = i / 100,
      weight = i === 0 || i === 30000 ? 0.5 : 1;
    headAngle += weight * r.head(t) * 0.00001;
    eyeAngle += weight * r.recorded(t) * 0.00001;
  }
  assert.ok(Math.abs(headAngle - 14) < 1e-6);
  assert.ok(Math.abs(eyeAngle - headAngle) < 1e-6);
});
test("VEMP activation affects amplitude without changing pathway or peak timing", () => {
  const full = A.vempModel({ type: "c", activation: 100, age: "younger" }),
    weak = A.vempModel({ type: "c", activation: 20, age: "younger" });
  assert.equal(full.record, weak.record);
  assert.equal(full.organ, weak.organ);
  assert.ok(Math.abs(weak.trace(13) / full.trace(13) - 0.2) < 1e-12);
  assert.equal(
    A.vempModel({ type: "c", activation: 0, age: "younger" }).trace(13),
    0,
  );
  assert.ok(full.trace(13) > 0 && full.trace(23) < 0);
  const o = A.vempModel({ type: "o", activation: 100, age: "younger" });
  assert.ok(o.trace(10) < 0 && o.trace(15) > 0);
  assert.match(o.record, /对侧/);
  assert.ok(
    A.vempModel({ type: "o", activation: 100, age: "older" }).scale < o.scale,
  );
});
test("sensory conditions remove visual input and reduce surface information without assigning a lesion side", () => {
  const base = A.postureModel({
      eyes: "open",
      surface: "firm",
      profile: "balanced",
    }),
    closed = A.postureModel({
      eyes: "closed",
      surface: "firm",
      profile: "balanced",
    }),
    both = A.postureModel({
      eyes: "closed",
      surface: "foam",
      profile: "balanced",
    });
  assert.equal(closed.vision, 0);
  assert.ok(both.body < closed.body);
  assert.equal(both.vest, base.vest);
  assert.ok(base.sway < closed.sway && closed.sway < both.sway);
  for (const m of [base, closed, both])
    assert.ok(Math.abs(m.weights.reduce((a, b) => a + b, 0) - 1) < 1e-12);
});
test("audiogram followup improves low frequencies while conductive example retains an air bone gap", () => {
  const first = A.hearingModel({ pattern: "fluctuating", visit: "first" }),
    later = A.hearingModel({ pattern: "fluctuating", visit: "repeat" }),
    gap = A.hearingModel({ pattern: "conductive", visit: "first" });
  assert.equal(first.air[0] - later.air[0], 25);
  assert.deepEqual(first.air.slice(0, 5), first.bone);
  assert.deepEqual(later.air.slice(0, 5), later.bone);
  assert.equal(first.air.at(-1), later.air.at(-1));
  assert.equal(gap.air[0] - gap.bone[0], 30);
});

test("history graph places triggered onset after the action and worsening on existing symptoms", () => {
  const base = { pattern: "episodic", duration: "seconds" };
  const trigger = A.historyModel({ ...base, trigger: "starts" });
  const worsen = A.historyModel({ ...base, trigger: "worsens" });
  for (const action of trigger.actions) {
    assert.equal(trigger.signal(action - 0.01), 0);
    assert.equal(trigger.signal(action), 0);
    assert.ok(trigger.signal(action + 0.05) > 0.3);
    assert.ok(worsen.signal(action - 0.01) > 0.2);
    assert.ok(worsen.signal(action + 0.05) > worsen.signal(action - 0.01));
  }
  const continuous = A.historyModel({
    pattern: "continuous",
    trigger: "worsens",
    duration: "days",
  });
  assert.equal(continuous.signal(0.1), 0.62);
  assert.equal(continuous.signal(0.4), 0.62);
  assert.ok(continuous.signal(0.49) > 0.8);
  const spontaneous = A.historyModel({ ...base, trigger: "none" });
  assert.deepEqual(spontaneous.actions, []);
});

test("hearing diagram uses ear-specific masked bone symbols through 4000 Hz only", () => {
  const lesson = A.lessons.find((l) => l.id === "hearing");
  for (const pattern of ["fluctuating", "high", "conductive"]) {
    const model = A.hearingModel({ pattern, visit: "first" });
    assert.deepEqual(model.boneFreq, [250, 500, 1000, 2000, 4000]);
    assert.equal(model.bone.length, 5);
    assert.equal(model.air.length, 6);
    const result = lesson.render({
      pattern,
      visit: "first",
      context: "unknown",
    });
    assert.match(result.svg, /右掩蔽骨导/);
    assert.equal((result.svg.match(/>\[<\/text>/g) || []).length, 5);
    assert.doesNotMatch(result.svg, /&lt; 右骨导/);
  }
});

test("episodic dizziness does not invent fluctuating hearing evidence in stable audiograms", () => {
  const lesson = A.lessons.find((l) => l.id === "hearing");
  for (const pattern of ["high", "conductive"]) {
    const result = lesson.render({
      pattern,
      visit: "repeat",
      context: "episodic",
    });
    assert.match(result.feedback, /进一步询问有无听力波动/);
    assert.doesNotMatch(result.feedback, /本次记录到的听力波动/);
  }
  assert.match(
    lesson.render({
      pattern: "fluctuating",
      visit: "repeat",
      context: "episodic",
    }).feedback,
    /本次记录到的听力波动/,
  );
});
test("all legal categorical combinations and numeric limits render without nonfinite values", () => {
  for (const l of A.lessons) {
    const options = l.controls.map((c) =>
      c.type === "select" ? c.options.map((o) => o.value) : [c.min, c.max],
    );
    function visit(i, s) {
      if (i === l.controls.length) {
        const r = l.render(s);
        assert.doesNotMatch(r.svg, /NaN|Infinity|undefined/, l.id);
        return;
      }
      for (const v of options[i]) visit(i + 1, { ...s, [l.controls[i].id]: v });
    }
    visit(0, {});
  }
});
