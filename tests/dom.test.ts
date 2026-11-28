import { afterEach, describe, expect, it } from "bun:test";
import {
  copyTextToClipboard,
  downloadTextFile,
  prefersReducedMotion,
  scrollToSection,
} from "../client/src/lib/dom";

const realNavigator = (globalThis as { navigator?: unknown }).navigator;
const realDocument = (globalThis as { document?: unknown }).document;
const realCreateObjectURL = URL.createObjectURL;
const realRevokeObjectURL = URL.revokeObjectURL;

afterEach(() => {
  if (realNavigator === undefined) {
    delete (globalThis as { navigator?: unknown }).navigator;
  } else {
    (globalThis as { navigator?: unknown }).navigator = realNavigator;
  }
  if (realDocument === undefined) {
    delete (globalThis as { document?: unknown }).document;
  } else {
    (globalThis as { document?: unknown }).document = realDocument;
  }
  URL.createObjectURL = realCreateObjectURL;
  URL.revokeObjectURL = realRevokeObjectURL;
});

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

  it("copies when a clipboard is present and reports a rejection as false", async () => {
    let written = "";
    (globalThis as { navigator?: unknown }).navigator = {
      clipboard: {
        writeText: async (text: string) => {
          written = text;
        },
      },
    };
    expect(await copyTextToClipboard("hello")).toBe(true);
    expect(written).toBe("hello");

    (globalThis as { navigator?: unknown }).navigator = {
      clipboard: {
        writeText: async () => {
          throw new Error("denied");
        },
      },
    };
    expect(await copyTextToClipboard("hello")).toBe(false);
  });

  it("scrolls immediately when reduced motion is preferred", () => {
    (globalThis as { window?: unknown }).window = {
      matchMedia: () => ({ matches: true }),
    };
    let behaviour = "";
    const fakeEl = {
      scrollIntoView: (opts: ScrollIntoViewOptions) => {
        behaviour = opts.behavior ?? "";
      },
    } as unknown as HTMLElement;
    scrollToSection(fakeEl);
    expect(behaviour).toBe("auto");
    expect(prefersReducedMotion()).toBe(true);
    delete (globalThis as { window?: unknown }).window;
  });

  it("does nothing when there is no document to download into", () => {
    expect(() => downloadTextFile("plan.txt", "hello plan")).not.toThrow();
  });

  it("downloads a text file through a temporary anchor when a DOM exists", () => {
    let clicked = false;
    let removed = false;
    let revoked = "";
    const anchor = {
      href: "",
      download: "",
      click: () => {
        clicked = true;
      },
      remove: () => {
        removed = true;
      },
    };
    (globalThis as { document?: unknown }).document = {
      createElement: () => anchor,
      body: {
        append: () => {
          // No-op stub: the anchor is only tracked, never rendered.
        },
      },
    };
    URL.createObjectURL = () => "blob:fake";
    URL.revokeObjectURL = (url: string) => {
      revoked = url;
    };

    downloadTextFile("plan.txt", "hello plan");
    expect(anchor.href).toBe("blob:fake");
    expect(anchor.download).toBe("plan.txt");
    expect(clicked).toBe(true);
    expect(removed).toBe(true);
    expect(revoked).toBe("blob:fake");
  });
});
