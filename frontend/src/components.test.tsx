import React from "react";
import { it, expect } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Wave, ErrorLine } from "./widgets";
it("escapes server messages and hides an empty error", () => {
  expect(renderToStaticMarkup(<ErrorLine error="<script>" />)).toContain(
    "&lt;script&gt;",
  );
  expect(renderToStaticMarkup(<ErrorLine error="" />)).toBe("");
  expect(renderToStaticMarkup(<Wave />)).toContain("aria-hidden");
});
