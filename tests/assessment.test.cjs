const test = require("node:test");
const assert = require("node:assert/strict");
const A = require("../dist/assessment.js");
const classroom = require("../dist/classroom-core.js");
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
      assert.ok(r.metrics.length >= 1);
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
  assert.ok(early.catchup(105) > clean.catchup(105));
  assert.ok(clean.catchup(195) > early.catchup(195));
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
test("VEMP emg affects amplitude without changing pathway or peak timing", () => {
  const full = A.vempModel({ type: "c", emg: 100, age: "younger" }),
    weak = A.vempModel({ type: "c", emg: 20, age: "younger" });
  assert.equal(full.record, weak.record);
  assert.equal(full.organ, weak.organ);
  assert.ok(Math.abs(weak.trace(13) / full.trace(13) - 0.2) < 1e-12);
  assert.equal(A.vempModel({ type: "c", emg: 0, age: "younger" }).trace(13), 0);
  assert.ok(full.trace(13) > 0 && full.trace(23) < 0);
  const o = A.vempModel({ type: "o", emg: 100, age: "younger" });
  assert.ok(o.trace(10) < 0 && o.trace(15) > 0);
  assert.match(o.record, /对侧/);
  assert.ok(A.vempModel({ type: "o", emg: 100, age: "older" }).scale < o.scale);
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

test("history duration is represented by a physical time scale and episode bracket", () => {
  for (const pattern of ["episodic", "continuous"])
    for (const trigger of ["starts", "worsens", "none"]) {
      for (const [duration, expectedSeconds] of [
        ["seconds", 20],
        ["minutes", 1200],
        ["hours", 3600],
        ["days", 172800],
      ]) {
        const m = A.historyModel({ pattern, trigger, duration });
        assert.equal(m.durationSeconds, expectedSeconds);
        assert.ok(
          Math.abs(m.windowSeconds * m.episodeWidth - expectedSeconds) < 1e-8,
        );
      }
    }
});

test("vHIT saccade onset and head-motion boundary agree, including crossing the boundary", () => {
  for (const onset of [80, 135, 140, 175, 210]) {
    const m = A.hitModel({
      gain: 0.5,
      saccade: onset,
      artifact: "clean",
      probe: onset,
    });
    assert.equal(m.catchup(onset - 1), 0);
    assert.equal(m.catchup(onset), 0);
    assert.ok(m.catchup(onset + 1) > 0);
    assert.equal(m.catchup(onset + 40), 0);
    assert.equal(m.catchup(onset + 41), 0);
    assert.equal(m.covert, onset < 140);
  }
  const after = A.hitModel({
    gain: 0.5,
    saccade: 175,
    artifact: "clean",
    probe: 195,
  });
  assert.equal(after.probeRatio, null);
  assert.ok(after.recorded(195) > 0);
  const actual = A.hitModel({
    gain: 0.5,
    saccade: 80,
    artifact: "slip",
    probe: 100,
  });
  assert.ok(actual.probeRatio > actual.gain);
});

test("cVEMP normalization cancels muscle scaling while oVEMP depends on gaze instead of neck activity", () => {
  const small = A.vempModel({
    type: "c",
    emg: 40,
    age: "younger",
    gaze: "forward",
  });
  const large = A.vempModel({
    type: "c",
    emg: 160,
    age: "younger",
    gaze: "up",
  });
  assert.ok(Math.abs(large.peakToPeak / small.peakToPeak - 4) < 1e-12);
  assert.equal(large.normalizedPP, small.normalizedPP);
  for (const t of [10, 13, 23, 30])
    assert.equal(large.normalized(t), small.normalized(t));
  const relaxed = A.vempModel({ type: "c", emg: 0, age: "younger" });
  assert.equal(relaxed.normalizedPP, null);
  assert.equal(relaxed.normalized(13), null);
  const up = A.vempModel({ type: "o", emg: 0, gaze: "up", age: "younger" });
  const up2 = A.vempModel({ type: "o", emg: 200, gaze: "up", age: "younger" });
  const forward = A.vempModel({
    type: "o",
    emg: 200,
    gaze: "forward",
    age: "younger",
  });
  assert.equal(up.peakToPeak, up2.peakToPeak);
  assert.ok(up.peakToPeak > forward.peakToPeak);
});

test("caloric symmetry is unchanged by uniform scaling but total response distinguishes the two", () => {
  const strong = A.caloricModel({ rw: 20, rc: 20, lw: 20, lc: 20 });
  const small = A.caloricModel({ rw: 2, rc: 2, lw: 2, lc: 2 });
  assert.equal(small.uw, strong.uw);
  assert.equal(small.dp, strong.dp);
  assert.equal(strong.total, 10 * small.total);
});

test("follow-up hearing reads frequency-specific change against a retained first measurement", () => {
  const l = A.lessons.find((x) => x.id === "hearing");
  const low = l.render({ ...defaults(l), visit: "repeat", frequency: "250" });
  const high = l.render({ ...defaults(l), visit: "repeat", frequency: "8000" });
  assert.match(low.svg, /灰虚线：第一次右气导/);
  assert.match(low.feedback, /听阈降低 25 dB/);
  assert.match(high.feedback, /两次相同/);
  const initialHigh = l.render({
    ...defaults(l),
    visit: "first",
    frequency: "8000",
  });
  assert.equal(
    initialHigh.metrics.find((m) => m.label === "当前频率的气骨导间距").value,
    "未测骨导",
  );
});

test("VEMP result cards distinguish raw microvolts, unitless correction and an undefined zero-EMG ratio", () => {
  const lesson = A.lessons.find((l) => l.id === "vemp");
  const state = defaults(lesson);
  const small = lesson.render({ ...state, type: "c", emg: 40 });
  const large = lesson.render({ ...state, type: "c", emg: 160 });
  const raw = (r) => r.metrics.find((m) => m.label === "原始峰峰幅度（模拟）");
  const corrected = (r) =>
    r.metrics.find((m) => m.label === "校正峰峰幅度（无量纲）");
  assert.match(raw(small).value, /μV$/);
  assert.ok(
    Math.abs(parseFloat(raw(large).value) / parseFloat(raw(small).value) - 4) <
      0.01,
  );
  assert.equal(corrected(small).value, corrected(large).value);
  assert.ok(
    Math.abs(
      parseFloat(corrected(small).value) - parseFloat(raw(small).value) / 40,
    ) < 0.01,
  );
  const zero = lesson.render({ ...state, type: "c", emg: 0 });
  assert.equal(raw(zero).value, "0 μV");
  assert.match(corrected(zero).value, /未定义/);
  const ocular = lesson.render({ ...state, type: "o", gaze: "up" });
  assert.equal(ocular.metrics.length, 1);
  assert.ok(raw(ocular));
  assert.equal(corrected(ocular), undefined);
});

test("local-action presets preserve other nondefault parameters through classroom.change", () => {
  const comparisons = [
    {
      id: "posture",
      label: "只闭眼",
      before: { eyes: "open", surface: "foam", profile: "vestibular" },
      expected: { eyes: "closed", surface: "foam", profile: "vestibular" },
    },
    {
      id: "posture",
      label: "闭眼，再换泡沫",
      before: { eyes: "open", surface: "firm", profile: "visual" },
      expected: { eyes: "closed", surface: "foam", profile: "visual" },
    },
    {
      id: "vhit",
      label: "同样眼动，加上滑移",
      before: { gain: 0.8, saccade: 100, artifact: "clean", probe: 125 },
      expected: { gain: 0.8, saccade: 100, artifact: "slip", probe: 125 },
    },
    {
      id: "hearing",
      label: "加入一小时自发发作",
      before: {
        pattern: "conductive",
        visit: "first",
        frequency: "8000",
        context: "unknown",
      },
      expected: {
        pattern: "conductive",
        visit: "first",
        frequency: "8000",
        context: "episodic",
      },
    },
  ];
  for (const c of comparisons) {
    const lesson = A.lessons.find((l) => l.id === c.id);
    const preset = lesson.presets.find((p) => p.label === c.label);
    const after = classroom.change(lesson, c.before, preset.values);
    assert.deepEqual(after, c.expected, c.id + " / " + c.label);
    if (c.id === "hearing") {
      const result = lesson.render(after);
      assert.match(result.feedback, /气骨导间距/);
      assert.match(result.feedback, /进一步询问有无听力波动/);
      assert.doesNotMatch(result.feedback, /本次记录到的听力波动/);
    }
    if (c.id === "vhit") {
      const beforeModel = A.hitModel(c.before),
        afterModel = A.hitModel(after);
      for (const time of [40, 80, 100, 120, 150]) {
        assert.equal(afterModel.smooth(time), beforeModel.smooth(time));
        assert.equal(afterModel.catchup(time), beforeModel.catchup(time));
      }
      assert.notEqual(afterModel.recorded(43), beforeModel.recorded(43));
    }
  }
});

test("named complete assessment scenarios establish their stated mode from another mode", () => {
  const vemp = A.lessons.find((l) => l.id === "vemp");
  const flat = vemp.presets.find((p) => p.label === "oVEMP：平视记录");
  const ocular = classroom.change(
    vemp,
    { type: "c", emg: 160, age: "older", gaze: "up" },
    flat.values,
  );
  assert.equal(ocular.type, "o");
  assert.equal(ocular.gaze, "forward");
  assert.equal(ocular.age, "younger");
  assert.equal(ocular.emg, 160);
  assert.equal(
    classroom.visible(
      vemp.controls.find((c) => c.id === "emg"),
      ocular,
    ),
    false,
  );
  const hearing = A.lessons.find((l) => l.id === "hearing");
  const repeat = hearing.presets.find((p) => p.label === "复查时低频改善");
  const later = classroom.change(
    hearing,
    {
      pattern: "conductive",
      visit: "first",
      frequency: "250",
      context: "positional",
    },
    repeat.values,
  );
  assert.equal(later.pattern, "fluctuating");
  assert.equal(later.visit, "repeat");
  assert.match(hearing.render(later).feedback, /听阈降低 25 dB/);
  const caloric = A.lessons.find((l) => l.id === "caloric");
  const weaker = caloric.presets.find((p) => p.label === "左耳反应较小");
  const result = A.caloricModel(
    classroom.change(
      caloric,
      { rw: 2, rc: 2, lw: 60, lc: 60, stimulus: "lc" },
      weaker.values,
    ),
  );
  assert.ok(result.left < result.right);
});

test("vHIT full-gain teaching state hides inactive saccade timing and first directs the student to lower gain", () => {
  const lesson = A.lessons.find((l) => l.id === "vhit");
  const saccade = lesson.controls.find((c) => c.id === "saccade");
  assert.deepEqual(saccade.hiddenWhen, { gain: 1 });
  const full = lesson.render({ ...defaults(lesson), gain: 1 });
  assert.match(full.feedback, /先降低增益/);
  assert.doesNotMatch(full.feedback, /比较扫视发生在头动过程中还是头动之后/);
  const reduced = lesson.render({
    ...defaults(lesson),
    gain: 0.5,
    saccade: 100,
  });
  assert.match(reduced.feedback, /100 ms 开始/);
  assert.match(reduced.feedback, /隐性扫视/);
  assert.match(reduced.feedback, /比较扫视发生在头动过程中还是头动之后/);
});
