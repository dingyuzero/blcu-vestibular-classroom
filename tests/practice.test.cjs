const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  lessons,
  caseData,
  caseModel,
  wearableModel,
} = require("../dist/practice.js");
test("new neurologic signs change case priority as soon as they are disclosed", () => {
  assert.equal(
    caseModel({ case: "acute", stage: 0, action: "position" }).priority,
    false,
  );
  assert.equal(
    caseModel({ case: "acute", stage: 1, action: "position" }).priority,
    true,
  );
  assert.equal(
    caseModel({ case: "acute", stage: 1, action: "urgent" }).match,
    true,
  );
  for (const id of Object.keys(caseData).filter((x) => x !== "acute"))
    assert.equal(
      caseModel({ case: id, stage: 2, action: "urgent" }).priority,
      false,
    );
});
test("two motion sensors reconstruct relative rotation and preserve zero motion", () => {
  for (const amplitude of [10, 30, 45])
    for (const coupling of [0, 0.2, 0.8, 1])
      for (const phase of [0, 90, 180, 270, 360]) {
        const m = wearableModel({ amplitude, coupling, phase });
        assert.ok(Math.abs(m.head - m.trunk - m.relative) < 1e-12);
        if (coupling === 1) assert.ok(Math.abs(m.relative) < 1e-12);
        if (phase === 90)
          assert.ok(Math.abs(m.relative - amplitude * (1 - coupling)) < 1e-12);
      }
});

test("changing cases requests a fresh history and unanswered action, with named reveal stages", () => {
  const lesson = lessons.find((l) => l.id === "cases");
  assert.deepEqual(lesson.controls.find((c) => c.id === "case").resets, {
    stage: 0,
    action: "pending",
  });
  assert.deepEqual(lesson.controls.find((c) => c.id === "stage").ticks, [
    { value: 0, label: "病史" },
    { value: 1, label: "查体" },
    { value: 2, label: "完整资料" },
  ]);
});

test("complete cases ask for an answer before revealing the explanation, while urgent clues remain actionable", () => {
  const lesson = lessons.find((l) => l.id === "cases");
  const nonurgentPending = [];
  for (const [id, data] of Object.entries(caseData)) {
    for (const stage of [0, 1, 2]) {
      const pending = lesson.render({ case: id, stage, action: "pending" });
      assert.doesNotMatch(pending.svg, /NaN|undefined|Infinity/);
      if (id === "acute" && stage >= 1) {
        assert.match(pending.feedback, /及时进入急诊\/卒中评估路径/);
      } else {
        assert.ok(!pending.feedback.includes(data.why));
        if (stage === 2) {
          assert.match(pending.feedback, /先选择下一步/);
          nonurgentPending.push(pending.feedback);
        }
      }
    }
    if (id !== "acute") {
      const answered = lesson.render({
        case: id,
        stage: 2,
        action: data.action,
      });
      assert.ok(answered.feedback.includes(data.why));
      assert.match(answered.feedback, /这个选择抓住了当前重点/);
    }
  }
  assert.equal(new Set(nonurgentPending).size, 1);
});

test("wearable curves show head minus trunk at every plotted phase and name their phase axis", () => {
  const lesson = lessons.find((l) => l.id === "wearables");
  assert.deepEqual(lesson.animation, {
    control: "phase",
    duration: 8000,
    loop: true,
    label: "循环播放",
  });
  for (const amplitude of [10, 45]) {
    for (const coupling of [0, 0.5, 1]) {
      const state = { amplitude, coupling, phase: 90 },
        result = lesson.render(state);
      assert.match(result.svg, /周期位置（°）/);
      const curves = [
        ...result.svg.matchAll(/<polyline points="([^"]+)"/g),
      ].map((match) =>
        match[1].split(" ").map((point) => point.split(",").map(Number)),
      );
      assert.equal(curves.length, 3);
      for (let i = 0; i <= 180; i++) {
        const expected = wearableModel({ ...state, phase: i * 2 });
        const plotted = curves.map((curve) => (220 - curve[i][1]) / 3.4);
        for (const [index, key] of ["head", "trunk", "relative"].entries())
          assert.ok(Math.abs(plotted[index] - expected[key]) < 1e-10);
        assert.ok(Math.abs(plotted[0] - plotted[1] - plotted[2]) < 1e-10);
      }
    }
  }
});
