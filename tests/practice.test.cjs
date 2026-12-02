const test = require("node:test"),
  assert = require("node:assert/strict");
const { caseData, caseModel, wearableModel } = require("../dist/practice.js");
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
