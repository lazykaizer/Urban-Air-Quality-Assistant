import { describe, expect, it } from "bun:test";
import {
  copyTextToClipboard,
  prefersReducedMotion,
  scrollToSection,
} from "../client/src/lib/dom";

describe("DOM helpers in non-browser environment", () => {
  it("guards prefersReducedMotion outside a DOM", () => {
    expect(prefersReducedMotion()).toBe(false);
  });

  it("handles null element and invokes scrollIntoView safely", () => {
    expect(() => scrollToSection(null)).not.toThrow();

    let called = false;
    const fakeEl = {
      scrollIntoView: (opts: ScrollIntoViewOptions) => {
        called = opts.block === "start";
      },
    } as unknown as HTMLElement;

    scrollToSection(fakeEl);
    expect(called).toBe(true);
  });

  it("reports unavailable clipboard honestly", async () => {
    expect(await copyTextToClipboard("hello")).toBe(false);
  });
});
