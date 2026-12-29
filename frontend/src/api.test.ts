import { it, expect } from "vitest";
import { average } from "./api";
it("excludes abstentions and keeps zero", () => {
  expect(average([null, 0, 80])).toBe(40);
  expect(average([])).toBeNull();
});
