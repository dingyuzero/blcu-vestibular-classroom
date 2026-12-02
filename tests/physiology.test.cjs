const test = require("node:test");
const assert = require("node:assert/strict");
const { lessons, model } = require("../dist/physiology.js");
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
      assert.ok(r.metrics.length >= 2);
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
