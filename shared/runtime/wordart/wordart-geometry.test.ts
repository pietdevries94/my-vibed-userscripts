import { columnShift, drawingSize, slantedSize, warpedSize } from "./wordart-geometry.ts";
import assert from "node:assert/strict";
import { test } from "node:test";

test("a drawing is 15% bigger than its text, rounded up", () => {
  assert.deepEqual(drawingSize({ height: 200, width: 700.2 }), { height: 230, width: 806 });
});

test("the arc lifts the middle 100px over its ends, on a canvas 100px taller", () => {
  assert.equal(columnShift("arc", 0, 800), 100);
  assert.equal(columnShift("arc", 400, 800), 0);
  assert.equal(columnShift("arc", 800, 800), 100);
  assert.deepEqual(warpedSize("arc", { height: 300, width: 800 }), { height: 400, width: 800 });
  assert.deepEqual(warpedSize("blues-wave", { height: 300, width: 800 }), {
    height: 300,
    width: 800,
  });
});

test("the waves swing 15px every 60px for Blues, and 30px in four waves for Aqua", () => {
  assert.equal(columnShift("blues-wave", 0, 800), 15);
  assert.ok(Math.abs(columnShift("blues-wave", 60 * Math.PI, 800) + 15) < 1e-9);
  assert.equal(columnShift("aqua-wave", 0, 800), 30);
  assert.ok(Math.abs(columnShift("aqua-wave", 100 * Math.PI, 800) + 30) < 1e-9);
});

test("a slant of 45 degrees adds the width to the height", () => {
  const size = slantedSize({ height: 100, width: 300 }, -45);
  assert.equal(size.width, 300);
  assert.ok(Math.abs(size.height - 400) < 1e-9);
});
