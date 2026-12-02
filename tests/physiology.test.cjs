const test = require("node:test");
const assert = require("node:assert/strict");
const { lessons, model } = require("../dist/physiology.js");
const classroom = require("../dist/classroom-core.js");
const defaults = (id) =>
  Object.fromEntries(
    lessons.find((l) => l.id === id).controls.map((c) => [c.id, c.value]),
  );
const close = (a, b, tol = 1e-10) =>
  assert.ok(Math.abs(a - b) < tol, `${a} != ${b}`);

test("all six physiology lessons render every conceptual comparison and control limit", () => {
  assert.deepEqual(
    lessons.map((l) => l.id),
    ["anatomy", "canals", "otolith", "vor", "sensory", "nystagmus"],
  );
  for (const lesson of lessons) {
    const d = defaults(lesson.id);
    const states = [d, ...lesson.presets.map((p) => ({ ...d, ...p.values }))];
    for (const control of lesson.controls) {
      const options =
        control.type === "select"
          ? control.options.map((o) => o.value)
          : [control.min, control.max];
      states.push(...options.map((v) => ({ ...d, [control.id]: v })));
    }
    for (const state of states) {
      const r = lesson.render(state);
      assert.ok(r.feedback.length > 20);
      assert.ok(Array.isArray(r.metrics));
      assert.ok(r.metrics.every((m) => m.label && m.value !== undefined));
      assert.match(r.svg, /viewBox="0 0 900 460"/);
      assert.match(r.svg, /<title>/);
      assert.doesNotMatch(r.svg, /NaN|Infinity|undefined/);
      assert.ok(lesson.sources.every((s) => s.url.startsWith("https://")));
    }
  }
});

test("left-right push-pull balances at rest and reverses for opposite head turns", () => {
  for (const speed of [-90, -45, 0, 45, 90]) {
    const m = model.canalModel({ speed, left: 100 }),
      opposite = model.canalModel({ speed: -speed, left: 100 });
    close(m.left + m.right, 120);
    close(m.left, opposite.right);
    close(m.difference, -opposite.difference);
  }
  const rest = model.canalModel({ speed: 0, left: 30 });
  assert.equal(rest.left, 18);
  assert.equal(rest.right, 60);
  assert.equal(rest.difference, -42);
});

test("tilt and translation pair the horizontal component without falsely matching the full vector", () => {
  for (const angle of [0, 10, 25, 30, 40]) {
    const tilt = model.otolithModel({ mode: "tilt", angle }),
      move = model.otolithModel({ mode: "translation", angle });
    close(tilt.netX, move.netX);
    close(Math.hypot(tilt.netX, tilt.netZ), 9.81);
    close(move.netZ, 9.81);
    if (angle > 0) assert.ok(move.netZ > tilt.netZ);
  }
  close(model.otolithModel({ mode: "tilt", angle: 30 }).netX, 4.905);
});

test("switching from a chosen tilt to translation preserves the horizontal signal at 40 degrees and other starting angles", () => {
  const lesson = lessons.find((l) => l.id === "otolith");
  const preset = lesson.presets.find((p) => p.values.mode === "translation");
  assert.equal(preset.label, "保持横向分量，改看平移");
  for (const angle of [0, 10, 25, 40]) {
    const start = { mode: "tilt", angle };
    const next = classroom.change(lesson, start, preset.values);
    assert.equal(next.mode, "translation");
    assert.equal(next.angle, angle);
    const tilted = model.otolithModel(start),
      moved = model.otolithModel(next);
    close(moved.netX, tilted.netX);
    close(moved.netZ, 9.81);
    if (angle > 0) assert.ok(moved.netZ > tilted.netZ);
    assert.deepEqual(classroom.change(lesson, next, preset.values), next);
  }
});

test("VOR and sensory scenarios name resulting states and recover them from different initial conditions", () => {
  for (const id of ["vor", "sensory"]) {
    const lesson = lessons.find((l) => l.id === id);
    let starts = [{}];
    for (const c of lesson.controls) {
      const values =
        c.type === "select" ? c.options.map((o) => o.value) : [c.min, c.max];
      starts = starts.flatMap((s) =>
        values.map((value) => ({ ...s, [c.id]: value })),
      );
    }
    for (const preset of lesson.presets) {
      assert.doesNotMatch(preset.label, /降低|降为|减弱|只让/);
      const expected = classroom.normalize(lesson, preset.values);
      for (const start of starts) {
        const next = classroom.change(lesson, start, preset.values);
        assert.deepEqual(next, expected);
        assert.doesNotMatch(lesson.render(next).svg, /NaN|Infinity|undefined/);
      }
    }
  }
  const sensory = lessons.find((l) => l.id === "sensory");
  const lowVision = sensory.presets.find((p) => p.values.visual === 10);
  const restored = classroom.change(
    sensory,
    { vision: "closed", scene: -12, visual: 0, proprio: 0, vestibular: 0 },
    lowVision.values,
  );
  close(model.sensoryModel(restored).estimate, 9 / 17);
  const vor = lessons.find((l) => l.id === "vor");
  const halfGain = vor.presets.find((p) => p.values.gain === 0.5);
  const half = classroom.change(
    vor,
    { gain: 0, phase: 270, amplitude: 30, delay: 90 },
    halfGain.values,
  );
  close(model.vorModel(half).gaze, model.vorModel(half).head / 2);
});

test("VOR preserves gaze at unit gain without lag and shows the residual at partial gain", () => {
  for (let phase = 0; phase <= 360; phase += 5) {
    const s = { gain: 1, amplitude: 20, delay: 0, phase };
    const perfect = model.vorModel(s);
    close(perfect.gaze, 0);
    close(perfect.slip, 0);
    const partial = model.vorModel({ ...s, gain: 0.5 });
    close(partial.gaze, partial.head / 2);
    const zero = model.vorModel({ ...s, gain: 0 });
    close(zero.gaze, zero.head);
    close(zero.eye, 0);
  }
  const lag = model.vorModel({ gain: 1, amplitude: 20, delay: 45, phase: 0 });
  assert.ok(Math.abs(lag.gaze) > 14);
});

test("VOR plot retains maximum gain and phase-lag curves inside its plotted region", () => {
  const lesson = lessons.find((l) => l.id === "vor");
  const r = lesson.render({
    ...defaults("vor"),
    gain: 1.5,
    amplitude: 30,
    delay: 90,
  });
  const curves = [
    ...r.svg.matchAll(/<polyline points="([^"]+)"[^>]*stroke-width="3"/g),
  ];
  for (const curve of curves) {
    const points = curve[1].split(" ").map((p) => p.split(",").map(Number));
    if (points.length < 100) continue;
    for (const [x, y] of points) {
      assert.ok(x >= 490 && x <= 855);
      assert.ok(y >= 78 && y <= 358);
    }
  }
});

test("sensory weights renormalize, remove unavailable vision, and move an estimate toward trusted cues", () => {
  const d = defaults("sensory"),
    equal = model.sensoryModel({ ...d, scene: 9 });
  close(
    equal.weights.reduce((a, b) => a + b, 0),
    1,
  );
  close(equal.estimate, 3);
  const distrust = model.sensoryModel({ ...d, scene: 9, visual: 10 });
  assert.ok(distrust.estimate < equal.estimate);
  const closed = model.sensoryModel({ ...d, vision: "closed" });
  assert.equal(closed.weights[0], 0);
  assert.equal(closed.estimate, 0);
  const unavailable = model.sensoryModel({
    ...d,
    visual: 0,
    proprio: 0,
    vestibular: 0,
  });
  assert.equal(unavailable.estimate, null);
  assert.deepEqual(unavailable.weights, [0, 0, 0]);
  assert.match(
    lessons
      .find((l) => l.id === "sensory")
      .render({ ...d, visual: 0, proprio: 0, vestibular: 0 }).feedback,
    /无法形成/,
  );
});

test("closed eyes hide unused visual controls and leave the visible result independent of their saved values", () => {
  const lesson = lessons.find((l) => l.id === "sensory");
  for (const id of ["scene", "visual"]) {
    const control = lesson.controls.find((c) => c.id === id);
    assert.deepEqual(control.visibleWhen, { vision: "open" });
    assert.equal(classroom.visible(control, { vision: "closed" }), false);
    assert.equal(classroom.visible(control, { vision: "open" }), true);
  }
  const closed = {
    ...defaults("sensory"),
    vision: "closed",
    scene: -12,
    visual: 0,
  };
  assert.deepEqual(
    lesson.render(closed),
    lesson.render({ ...closed, scene: 12, visual: 100 }),
  );
  const open = { ...closed, vision: "open", visual: 80 };
  assert.notEqual(
    model.sensoryModel(open).estimate,
    model.sensoryModel({ ...open, scene: 12 }).estimate,
  );
});

test("zero VOR gain hides ineffective phase lag and describes absent eye compensation", () => {
  const lesson = lessons.find((l) => l.id === "vor");
  const delay = lesson.controls.find((c) => c.id === "delay");
  assert.deepEqual(delay.hiddenWhen, { gain: 0 });
  for (const phase of [0, 60, 90, 270]) {
    const base = { ...defaults("vor"), gain: 0, phase, delay: 0 };
    const noLag = lesson.render(base),
      lagged = lesson.render({ ...base, delay: 90 });
    assert.deepEqual(lagged, noLag);
    assert.match(lagged.feedback, /眼动补偿为 0/);
    assert.doesNotMatch(lagged.feedback, /幅度足够|时相滞后/);
    close(model.vorModel({ ...base, delay: 90 }).eye, 0);
  }
  assert.match(
    lesson.render({ ...defaults("vor"), gain: 1, delay: 45 }).feedback,
    /时相滞后/,
  );
});

test("jerk nystagmus slow phase moves opposite to named fast phase, with continuous eye position", () => {
  for (const direction of ["right", "left"]) {
    const s = { direction, amplitude: 10, speed: 10, phase: 40 };
    const sign = direction === "right" ? 1 : -1;
    const a = model.nystagmusModel(s, 0.4),
      b = model.nystagmusModel(s, 0.95);
    assert.equal(a.phase, "慢相");
    assert.equal(b.phase, "快相");
    assert.equal(Math.sign(a.velocity), -sign);
    assert.equal(Math.sign(b.velocity), sign);
    close(model.nystagmusModel(s, 0).position, sign * 10);
    close(model.nystagmusModel(s, 0.88).position, -sign * 10);
    close(model.nystagmusModel(s, 1).position, sign * 10);
    close(a.period, 2 / 0.88);
    close(model.nystagmusModel({ ...s, speed: 20 }).period, a.period / 2);
  }
});

test("head drawing and head-coordinate gravity have the same right-tilt sign", () => {
  const lesson = lessons.find((l) => l.id === "otolith");
  assert.equal(lesson.controls[0].options[0].label, "头向右倾斜");
  for (const angle of [0, 10, 25, 40]) {
    const state = { mode: "tilt", angle },
      m = model.otolithModel(state);
    const renderedAngle = Number(
      lesson
        .render(state)
        .svg.match(/data-head-tilt="[^"]+" transform="rotate\(([-\d.]+)/)[1],
    );
    const theta = (renderedAngle * Math.PI) / 180;
    // SVG's clockwise rotation maps the head's right axis to (cos theta, sin theta).
    // Project world gravity (0, +g) onto that same depicted axis.
    close(9.81 * Math.sin(theta), m.gx);
    close(9.81 * Math.cos(theta), m.gz);
    if (angle > 0) assert.ok(225 + 115 * Math.sin(theta) > 225);
  }
  for (const mode of ["tilt", "translation"])
    assert.match(
      lesson.render({ mode, angle: 0 }).feedback,
      /两种情况都回到直立/,
    );
});

test("canal direction uses a circular arrow with the correct top-view rotation", () => {
  const lesson = lessons.find((l) => l.id === "canals");
  for (const speed of [-90, -5, 5, 90]) {
    const result = lesson.render({ speed, left: 100 });
    const points = result.svg
      .match(/data-head-turn="[^"]+"><polyline points="([^"]+)"/)[1]
      .split(" ")
      .map((point) => point.split(",").map(Number));
    const angle = ([x, y]) => Math.atan2(x - 231, 185 - y);
    assert.equal(
      Math.sign(angle(points.at(-1)) - angle(points[0])),
      -Math.sign(speed),
    );
    for (const [x, y] of points)
      close(Math.hypot(x - 231, y - 185), 118, 0.001);
  }
  assert.doesNotMatch(
    lesson.render({ speed: 0, left: 100 }).svg,
    /data-head-turn/,
  );
});

test("VOR eye arc starts at head direction and ends at world gaze direction", () => {
  const lesson = lessons.find((l) => l.id === "vor");
  for (const state of [
    { gain: 1, phase: 90, amplitude: 20, delay: 0 },
    { gain: 0.5, phase: 270, amplitude: 30, delay: 0 },
    { gain: 1.5, phase: 0, amplitude: 30, delay: 90 },
  ]) {
    const points = lesson
      .render(state)
      .svg.match(
        /data-eye-rotation="[^"]+" data-eye-from="[^"]+" data-eye-to="[^"]+"><polyline points="([^"]+)"/,
      )[1]
      .split(" ")
      .map((point) => point.split(",").map(Number));
    const angle = ([x, y]) => (Math.atan2(x - 225, 236 - y) * 180) / Math.PI;
    const head = state.amplitude * Math.sin((state.phase * Math.PI) / 180);
    const eye =
      -state.gain *
      state.amplitude *
      Math.sin(((state.phase - state.delay) * Math.PI) / 180);
    close(angle(points[0]), head, 0.001);
    close(angle(points.at(-1)), head + eye, 0.001);
  }
  for (const id of ["vor", "nystagmus"]) {
    const lesson = lessons.find((l) => l.id === id);
    assert.equal(lesson.animation.control, "phase");
    assert.equal(lesson.animation.duration, 8000);
    assert.equal(lesson.animation.loop, true);
  }
});

test("nystagmus uses a fixed eight-second view with speed-dependent slopes and cycle counts", () => {
  const lesson = lessons.find((l) => l.id === "nystagmus");
  for (const direction of ["left", "right"]) {
    for (const amplitude of [5, 10, 15]) {
      for (const speed of [5, 10, 30]) {
        const state = { direction, amplitude, speed, phase: 100 },
          segments = model.nystagmusTrace(state),
          sign = direction === "right" ? 1 : -1;
        close(segments[0].t0, 0);
        close(segments.at(-1).t1, 8);
        segments.forEach((segment, i) => {
          assert.ok(segment.t1 > segment.t0);
          const velocity =
            (segment.a1 - segment.a0) / (segment.t1 - segment.t0);
          close(
            velocity,
            segment.phase === "慢相"
              ? -sign * speed
              : (sign * speed * 0.88) / 0.12,
            1e-8,
          );
          assert.ok(Math.abs(segment.a0) <= amplitude + 1e-10);
          assert.ok(Math.abs(segment.a1) <= amplitude + 1e-10);
          if (i) {
            close(segment.t0, segments[i - 1].t1);
            close(segment.a0, segments[i - 1].a1);
          }
        });
        const svg = lesson.render(state).svg;
        assert.match(svg, />8 s<\/text>/);
        for (const match of svg.matchAll(/<polyline points="([^"]+)"/g))
          for (const [x, y] of match[1]
            .split(" ")
            .map((p) => p.split(",").map(Number))) {
            assert.ok(x >= 75 && x <= 845);
            assert.ok(y >= 246 && y <= 382);
          }
      }
    }
  }
  const base = { direction: "right", amplitude: 10, phase: 30 };
  assert.ok(
    model.nystagmusTrace({ ...base, speed: 20 }).length >
      model.nystagmusTrace({ ...base, speed: 10 }).length,
  );
});
