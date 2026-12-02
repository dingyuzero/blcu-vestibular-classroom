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
    assert.equal(
      result.metrics.find((m) => m.label === "当前反应阶段").value,
      "尚未开始",
    );
    assert.doesNotMatch(result.feedback, /仍有持续反应/);
    assert.match(
      lesson.render({ ...defaults(lesson), pattern, seconds: 5 }).feedback,
      /仍有持续反应/,
    );
    assert.equal(
      lesson
        .render({ ...defaults(lesson), pattern, seconds: 5 })
        .metrics.find((m) => m.label === "当前反应阶段").value,
      "持续反应",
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
      assert.ok(o.feedback.trim());
      assert.ok(Array.isArray(o.metrics));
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
  const lesson = lessons.find((l) => l.id === "patterns");
  for (const [seconds, expected] of [
    [1, "潜伏期"],
    [4, "正在增强"],
    [15, "正在消退"],
    [60, "反应很弱"],
  ]) {
    const output = lesson.render({
      ...defaults(lesson),
      pattern: "posterior",
      seconds,
    });
    assert.equal(
      output.metrics.find((m) => m.label === "当前反应阶段").value,
      expected,
    );
  }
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

test("HINTS metrics distinguish an applicable clinical context from an untrained examiner", () => {
  const lesson = lessons.find((l) => l.id === "acute");
  const state = { ...defaults(lesson), training: "no" };
  const untrained = lesson.render(state);
  assert.equal(untrained.metrics[0].label, "HINTS 使用条件");
  assert.match(untrained.metrics[0].value, /情境适用/);
  assert.match(untrained.metrics[0].value, /仍需受训检查者/);
  assert.doesNotMatch(untrained.metrics[0].value, /符合本页条件|检查者已受训/);
  assert.match(untrained.metrics[1].value, /受训人员/);
  const trained = lesson.render({ ...state, training: "yes" });
  assert.match(trained.metrics[0].value, /检查者已受训/);
  const notApplicable = lesson.render({
    ...state,
    course: "brief",
    nystagmus: "absent",
  });
  assert.match(notApplicable.metrics[0].value, /病程或眼震条件不适用/);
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

test("zero particle velocity distinguishes the upper equilibrium from the settled bottom", () => {
  const lesson = lessons.find((l) => l.id === "bppv");
  const top = models.particle(36, 12);
  const bottom = models.particle(0, 12);
  assert.ok(Math.abs(top.speed) < 1e-10);
  assert.ok(Math.sin(top.worldAngle) < -0.999);
  assert.ok(Math.sin(bottom.worldAngle) > 0.999);
  assert.equal(models.settlingState(top), "top");
  assert.equal(models.settlingState(bottom), "bottom");
  assert.equal(models.settlingState(models.particle(0, 0)), "moving");
  const topResult = lesson.render({ ...defaults(lesson), tilt: 36, time: 12 });
  assert.match(topResult.feedback, /仍在圆环上方/);
  assert.equal(
    topResult.metrics.find((m) => m.label === "当前运动状态").value,
    "上方尚未滑动",
  );
  assert.doesNotMatch(topResult.feedback, /已接近最低处/);
  assert.match(
    lesson.render({ ...defaults(lesson), tilt: 0, time: 12 }).feedback,
    /已接近最低处/,
  );
  assert.equal(
    lesson
      .render({ ...defaults(lesson), tilt: 0, time: 12 })
      .metrics.find((m) => m.label === "当前运动状态").value,
    "接近底部",
  );
  assert.equal(
    lesson
      .render({ ...defaults(lesson), tilt: 0, time: 1 })
      .metrics.find((m) => m.label === "当前运动状态").value,
    "正在沉降",
  );
  // A small perturbation of the ideal upper equilibrium must lower the particle.
  assert.ok(Math.sin(models.particle(35, 12).worldAngle) > 0.99);
  assert.ok(Math.sin(models.particle(37, 12).worldAngle) > 0.99);
});

test("zero extra cupular response is drawn as a neutral point rather than a directional arrow", () => {
  const lesson = lessons.find((l) => l.id === "bppv");
  const output = lesson.render({ ...defaults(lesson), location: "utricle" });
  const response = output.svg.match(
    /<g data-response="zero">([\s\S]*?)<\/g>/,
  )[1];
  assert.match(response, /<circle/);
  assert.doesNotMatch(response, /<path|<line/);
  assert.match(output.svg, /半规管内无游离颗粒/);
  assert.equal(
    output.metrics.find((m) => m.label === "当前运动状态").value,
    "管内无游离颗粒",
  );
  assert.equal(
    models.settlingState(models.particle(0, 0, false), false),
    "absent",
  );
});

test("utricle-only states describe zero extra canal response without promising pathological recurrence", () => {
  const lesson = lessons.find((l) => l.id === "bppv");
  for (const tilt of [-90, 0, 90])
    for (const time of [0, 4, 12]) {
      const result = lesson.render({
        ...defaults(lesson),
        location: "utricle",
        tilt,
        time,
      });
      assert.match(result.svg, /半规管没有游离颗粒，额外反应为零/);
      assert.match(result.feedback, /额外的壶腹反应为零/);
      assert.doesNotMatch(
        result.svg + result.feedback,
        /等待后反应减弱|再换方向可再出现/,
      );
      assert.equal(
        result.metrics.find((m) => m.label === "流动引起的相对反应").value,
        0,
      );
    }
});

test("eye schematics follow response strength and opposite fast-phase directions", () => {
  const lesson = lessons.find((l) => l.id === "patterns");
  assert.equal(models.eyeMotion("posterior", 1).amplitude, 0);
  assert.equal(models.eyeMotion("posterior", 9).direction, -1);
  assert.equal(models.eyeMotion("atypical", 9).direction, 1);
  assert.equal(models.eyeMotion("persistent", 9).direction, 0);
  assert.ok(
    models.eyeMotion("posterior", 9, 3).amplitude <
      models.eyeMotion("posterior", 9, 1).amplitude,
  );
  // Both samples are in the fast segment of the illustrative cycle. Screen y grows downward.
  assert.ok(
    models.eyeMotion("posterior", 9.1).offset <
      models.eyeMotion("posterior", 9).offset,
  );
  assert.ok(
    models.eyeMotion("atypical", 9.1).offset >
      models.eyeMotion("atypical", 9).offset,
  );
  assert.ok(
    models.eyeMotion("posterior", 9.1).torsion >
      models.eyeMotion("posterior", 9).torsion,
  );
  const output = lesson.render({ ...defaults(lesson), seconds: 9 });
  assert.match(output.svg, /相对眼震强度/);
  assert.match(output.svg, /箭头表示快相方向/);
  assert.match(
    lesson.render({ ...defaults(lesson), pattern: "persistent" }).svg,
    /方向尚未记录/,
  );
  assert.match(
    lesson.render({ ...defaults(lesson), seconds: 0 }).svg,
    /此刻反应接近零/,
  );
});

test("duration comparison retains overlap and acute continuous illness beyond the plotted three days", () => {
  const labels = (minutes) =>
    models.durationMatches(minutes).map((row) => row.label);
  assert.deepEqual(labels(60), ["前庭性偏头痛", "确诊梅尼埃病"]);
  assert.ok(!labels(1440).includes("急性持续前庭综合征"));
  assert.ok(labels(1441).includes("急性持续前庭综合征"));
  assert.deepEqual(labels(4320), ["前庭性偏头痛", "急性持续前庭综合征"]);
  assert.deepEqual(labels(10080), ["急性持续前庭综合征"]);
  const lesson = lessons.find((l) => l.id === "duration");
  const output = lesson.render(defaults(lesson));
  assert.match(output.svg, /data-duration-open-end="true"/);
  assert.match(output.svg, /可更久/);
  assert.match(output.explanation, /3 天不是上限/);
});

test("duration presets express their whole scenario and place persistent symptoms inside the continuous time band", () => {
  const lesson = lessons.find((l) => l.id === "duration");
  const acute = lesson.presets.find((p) => p.values.trigger === "ongoing");
  assert.ok(acute.values.minutes > 24 * 60);
  assert.ok(
    models
      .durationMatches(acute.values.minutes)
      .some((row) => row.label === "急性持续前庭综合征"),
  );
  const output = lesson.render({ ...defaults(lesson), ...acute.values });
  assert.match(output.feedback, /急性持续前庭综合征/);
  assert.match(output.feedback, /优先进入急诊神经评估/);
  const hearing = lesson.presets.find((p) => p.values.clue === "ear");
  assert.equal(hearing.values.minutes, 60);
  assert.equal(hearing.values.trigger, "spontaneous");
  assert.match(hearing.label, /一小时自发发作/);
  assert.match(hearing.label, /同侧听觉线索/);
});

test("onset diagrams distinguish a new triggered attack from aggravation of existing symptoms", () => {
  const position = models.onsetProfile("position"),
    ongoing = models.onsetProfile("ongoing"),
    spontaneous = models.onsetProfile("spontaneous");
  assert.equal(position.before, 0);
  assert.equal(position.after, 0);
  assert.ok(ongoing.before > 0);
  assert.equal(ongoing.before, ongoing.after);
  assert.ok(
    Math.max(...ongoing.points.map((point) => point[1])) > ongoing.before,
  );
  assert.equal(position.labels[1], "换位触发");
  assert.equal(spontaneous.labels[1], "自发开始");
  const lesson = lessons.find((l) => l.id === "duration");
  const outputs = ["position", "ongoing", "spontaneous"].map((trigger) =>
    lesson.render({ ...defaults(lesson), trigger }),
  );
  assert.equal(new Set(outputs.map((output) => output.svg)).size, 3);
  const urgent = lesson.render({
    ...defaults(lesson),
    minutes: 0.5,
    trigger: "position",
    clue: "neuro",
  });
  assert.match(urgent.feedback, /优先进入急诊神经评估/);
  assert.match(urgent.svg, /优先急诊神经评估/);
});

test("PPPD feedback names the actual present and absent aggravating contexts", () => {
  const lesson = lessons.find((l) => l.id === "pppd");
  const base = defaults(lesson);
  const none = lesson.render({
    ...base,
    upright: "no",
    motion: "no",
    visual: "no",
  });
  assert.match(none.feedback, /三类情境均未加重/);
  assert.doesNotMatch(none.feedback, /部分|另外两类/);
  const one = lesson.render({
    ...base,
    upright: "no",
    motion: "no",
    visual: "yes",
  });
  assert.match(one.feedback, /加重情境是复杂或移动视觉；直立、运动未加重/);
  const two = lesson.render({
    ...base,
    upright: "yes",
    motion: "yes",
    visual: "no",
  });
  assert.match(two.feedback, /加重情境是直立、运动；复杂或移动视觉未加重/);
  assert.doesNotMatch(two.feedback, /另外两类/);
  assert.match(lesson.render(base).feedback, /三类情境均会加重/);
  assert.match(
    lesson.render({ ...base, impact: "no" }).feedback,
    /当前未达到明显困扰或功能影响/,
  );
});

test("non-repeating animations target their real time controls and reset on changed experiment conditions", () => {
  for (const [id, control, resetOn] of [
    ["bppv", "time", ["tilt", "location"]],
    ["patterns", "seconds", ["pattern", "repeat"]],
  ]) {
    const lesson = lessons.find((l) => l.id === id),
      animation = lesson.animation;
    assert.equal(animation.control, control);
    assert.equal(animation.duration, 12000);
    assert.equal(animation.loop, false);
    assert.deepEqual(animation.resetOn, resetOn);
    assert.ok(
      lesson.controls.some(
        (item) => item.id === animation.control && item.type === "range",
      ),
    );
    for (const name of resetOn)
      assert.ok(lesson.controls.some((item) => item.id === name));
  }
});

test("positional eye playback preserves sub-second samples across the ninety-second record", () => {
  const { frame } = require("../dist/classroom-core.js");
  const lesson = lessons.find((l) => l.id === "patterns");
  const control = lesson.controls.find(
    (c) => c.id === lesson.animation.control,
  );
  assert.equal(control.step, 0.1);
  assert.equal(control.max, 90);
  const values = Array.from(
    { length: 61 },
    (_, i) => frame(control, lesson.animation, 0, (i * 1000) / 60, 1).value,
  );
  assert.ok(values.some((v) => !Number.isInteger(v)));
  for (let i = 1; i < values.length; i++) {
    assert.ok(values[i] >= values[i - 1]);
    assert.ok(values[i] - values[i - 1] <= 0.201);
  }
  const end = frame(control, lesson.animation, 0, lesson.animation.duration, 1);
  assert.equal(end.value, 90);
  assert.equal(end.done, true);
});
