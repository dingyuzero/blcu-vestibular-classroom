const test = require("node:test"),
  assert = require("node:assert/strict");
const { modelGaze, balanceModel } = require("../dist/rehabilitation.js");
test("perfect gaze compensation holds the target for fixed and counter-moving targets", () => {
  for (const target of ["fixed", "opposite"])
    for (const angle of [-30, -15, 0, 20, 30]) {
      const m = modelGaze({ angle, target, gain: 1 });
      assert.ok(Math.abs(m.gaze - m.target) < 1e-12);
      assert.equal(m.slip, 0);
      assert.ok(
        Math.abs(m.eye - (target === "fixed" ? -angle : -2 * angle)) < 1e-12,
      );
    }
});
test("partial compensation leaves the predicted geometric error", () => {
  const a = modelGaze({ angle: 20, target: "fixed", gain: 0.6 }),
    b = modelGaze({ angle: 20, target: "opposite", gain: 0.6 });
  assert.equal(a.gaze, 8);
  assert.equal(a.slip, -8);
  assert.equal(b.eye, -24);
  assert.equal(b.slip, -16);
});
test("balance tasks independently change base of support and available information", () => {
  const a = balanceModel({
      feet: "wide",
      vision: "open",
      surface: "firm",
      support: "yes",
    }),
    b = balanceModel({
      feet: "tandem",
      vision: "closed",
      surface: "foam",
      support: "yes",
    });
  assert.ok(a.width > b.width);
  assert.ok(a.vision && a.surface && a.support);
  assert.ok(!b.vision && !b.surface && b.support);
});
