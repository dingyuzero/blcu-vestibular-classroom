const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  frame,
  change,
  differences,
  visible,
} = require("../dist/classroom-core.js");
const clock = {
  id: "time",
  type: "range",
  value: 0,
  min: 0,
  max: 12,
  step: 0.1,
};
const lesson = {
  controls: [
    clock,
    {
      id: "mode",
      label: "记录方式",
      type: "select",
      value: "a",
      options: [
        { value: "a", label: "A" },
        { value: "b", label: "B" },
      ],
    },
    {
      id: "muscle",
      label: "颈肌",
      type: "range",
      value: 1,
      min: 0,
      max: 2,
      step: 0.1,
      visibleWhen: { mode: "a" },
    },
  ],
  animation: {
    control: "time",
    duration: 12000,
    loop: false,
    resetOn: ["mode"],
  },
};
test("irrelevant controls leave the visible form without losing their stored settings", () => {
  const { normalize } = require("../dist/classroom-core.js");
  const vhit = require("../dist/assessment.js").lessons.find(
    (l) => l.id === "vhit",
  );
  const saccade = vhit.controls.find((c) => c.id === "saccade");
  const original = normalize(vhit, { gain: 1, saccade: 195 });
  assert.equal(visible(saccade, original), false);
  const changed = change(vhit, original, { gain: 0.5 });
  assert.equal(visible(saccade, changed), true);
  assert.equal(changed.saccade, 195);
  const visual = { visibleWhen: { eyes: "open" }, hiddenWhen: { visual: 0 } };
  assert.equal(visible(visual, { eyes: "open", visual: 40 }), true);
  assert.equal(visible(visual, { eyes: "closed", visual: 40 }), false);
  assert.equal(visible(visual, { eyes: "open", visual: 0 }), false);
});
test("playback maps wall time to the named control and stops at the final frame", () => {
  assert.deepEqual(frame(clock, lesson.animation, 2, 1000), {
    value: 3,
    done: false,
  });
  assert.deepEqual(frame(clock, lesson.animation, 10, 5000), {
    value: 12,
    done: true,
  });
  assert.deepEqual(frame(clock, lesson.animation, 2, 1000, 0.5), {
    value: 2.5,
    done: false,
  });
  assert.deepEqual(
    frame(clock, { ...lesson.animation, loop: true }, 11, 2000),
    { value: 1, done: false },
  );
});
test("changing the cause restarts time, while explicit presets retain their intended moment", () => {
  assert.equal(
    change(lesson, { time: 10, mode: "a", muscle: 1 }, { mode: "b" }).time,
    0,
  );
  assert.equal(
    change(lesson, { time: 10, mode: "a", muscle: 1 }, { mode: "b", time: 6 })
      .time,
    6,
  );
  assert.equal(
    change(lesson, { time: 10, mode: "a", muscle: 1 }, { muscle: 0.5 }).time,
    10,
  );
});
test("comparison names changed parameters and distinguishes condition-specific controls", () => {
  const before = { time: 2, mode: "a", muscle: 1 },
    after = { time: 2, mode: "b", muscle: 0.5 };
  assert.equal(visible(lesson.controls[2], before), true);
  assert.equal(visible(lesson.controls[2], after), false);
  assert.deepEqual(differences(lesson, before, after), [
    { label: "记录方式", before: "A", after: "B" },
    { label: "颈肌", before: "1", after: "此情境不使用" },
  ]);
});
test("a new case begins with history and no inherited answer", () => {
  const l = require("../dist/practice.js").lessons.find(
    (l) => l.id === "cases",
  );
  const next = change(
    l,
    { case: "acute", stage: 2, action: "urgent" },
    { case: "position" },
  );
  assert.equal(next.stage, 0);
  assert.equal(next.action, "pending");
  const shared = change(l, next, { case: "acute", stage: 2, action: "urgent" });
  assert.equal(shared.stage, 2);
  assert.equal(shared.action, "urgent");
});
test("all playback and course-route references resolve to actual supported controls and lessons", () => {
  const ls = [
    "physiology",
    "assessment",
    "diseases",
    "rehabilitation",
    "practice",
  ].flatMap((n) => require("../dist/" + n + ".js").lessons);
  const { paths } = require("../dist/classroom-core.js");
  const animated = ls.filter((l) => l.animation);
  assert.equal(animated.length, 6);
  for (const l of animated) {
    const c = l.controls.find((c) => c.id === l.animation.control);
    assert.ok(
      c && c.type === "range" && c.max > c.min && l.animation.duration > 0,
      l.id,
    );
    for (const id of l.animation.resetOn || [])
      assert.ok(
        l.controls.some((c) => c.id === id),
        l.id,
      );
  }
  for (const p of paths) {
    assert.equal(p.lessons.length, new Set(p.lessons).size);
    for (const id of p.lessons) assert.ok(ls.some((l) => l.id === id));
  }
});
test("numeric inputs share the slider grid and numeric option types survive a DOM round trip", () => {
  const cases = require("../dist/practice.js").lessons.find(
    (l) => l.id === "cases",
  );
  assert.equal(
    change(
      cases,
      { case: "position", stage: 0, action: "pending" },
      { stage: "0.5" },
    ).stage,
    1,
  );
  const vor = require("../dist/physiology.js").lessons.find(
    (l) => l.id === "vor",
  );
  assert.equal(
    change(
      vor,
      { gain: 1, phase: 60, amplitude: 20, delay: 0 },
      { gain: "0.73" },
    ).gain,
    0.75,
  );
  const duration = require("../dist/diseases.js").lessons.find(
    (l) => l.id === "duration",
  );
  const defaults = Object.fromEntries(
    duration.controls.map((c) => [c.id, c.value]),
  );
  const changed = change(duration, defaults, {
    minutes: String(defaults.minutes),
  });
  assert.deepEqual(differences(duration, defaults, changed), []);
});
test("students can find experiments by common Chinese names and case-insensitive abbreviations", () => {
  const { searchLessons } = require("../dist/classroom-core.js");
  const ls = [
    "physiology",
    "assessment",
    "diseases",
    "rehabilitation",
    "practice",
  ].flatMap((n) => require("../dist/" + n + ".js").lessons);
  const cases = [
    ["耳石症", "bppv"],
    ["CVEMP", "vemp"],
    ["oVEMP", "vemp"],
    ["mCTSIB", "posture"],
    ["IMU", "wearables"],
    ["Meniere", "migraine"],
    ["前庭诱发肌源性电位", "vemp"],
    ["teach back", "communication"],
    ["HINTS", "acute"],
  ];
  for (const [query, id] of cases)
    assert.ok(
      searchLessons(ls, query).some((l) => l.id === id),
      query,
    );
  assert.ok(searchLessons(ls, "VOR x1").some((l) => l.id === "gaze-training"));
  assert.ok(searchLessons(ls, "眼震 慢相").some((l) => l.id === "nystagmus"));
  assert.deepEqual(searchLessons(ls, "没有这个实验xyz"), []);
  assert.equal(searchLessons(ls, "").length, 28);
});
