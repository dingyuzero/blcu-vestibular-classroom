const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  modelGaze,
  balanceModel,
  outcomeModel,
  lessons,
} = require("../dist/rehabilitation.js");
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
test("the same center of mass projection crosses a narrowed base without changing the sensory inputs", () => {
  const state = {
    feet: "wide",
    offset: 50,
    vision: "open",
    surface: "firm",
    support: "yes",
  };
  const wide = balanceModel(state),
    together = balanceModel({ ...state, feet: "together" }),
    tandem = balanceModel({ ...state, feet: "tandem" });
  assert.equal(wide.offset, tandem.offset);
  assert.ok(wide.within && !together.within && !tandem.within);
  assert.equal(together.spacing - 35, 5, "adjacent feet leave a small gap");
  assert.equal(tandem.width * 2, 35, "tandem width equals one foot width");
  const closed = balanceModel({ ...state, vision: "closed" });
  assert.equal(closed.width, wide.width);
  assert.equal(closed.offset, wide.offset);
});
test("follow-up cases distinguish examination changes from task performance and participation", () => {
  for (const goal of ["walk", "read", "work"]) {
    const d = outcomeModel({ scenario: "discordant", goal });
    assert.notEqual(d.rows[0].before, d.rows[0].after);
    assert.equal(d.rows[1].before, d.rows[1].after);
    assert.equal(d.rows[2].before, d.rows[2].after);
    const t = outcomeModel({ scenario: "task", goal });
    assert.notEqual(t.rows[1].before, t.rows[1].after);
    assert.notEqual(t.rows[2].before, t.rows[2].after);
    const l = lessons.find((l) => l.id === "outcomes");
    assert.match(
      l.render({ scenario: "discordant", goal, reveal: "test" }).feedback,
      /还不知道实际任务与生活/,
    );
    assert.match(
      l.render({ scenario: "discordant", goal, reveal: "all" }).feedback,
      /未改变/,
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
