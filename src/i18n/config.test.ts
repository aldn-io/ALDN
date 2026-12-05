import { describe, expect, it } from "vitest";
import { isLocale, negotiateLocale, otherLocale } from "./config";

describe("negotiateLocale", () => {
  it.each([
    ["fr-FR,fr;q=0.9,en-US;q=0.8,en;q=0.7", "fr"],
    ["en-US,en;q=0.9", "en"],
    ["fr-CH", "fr"],
    ["de-DE,de;q=0.9,fr;q=0.5,en;q=0.3", "fr"],
    ["en;q=0.2, fr;q=0.8", "fr"],
    ["FR", "fr"],
  ])("%s → %s", (header, expected) => {
    expect(negotiateLocale(header)).toBe(expected);
  });

  it("falls back to English when nothing matches", () => {
    expect(negotiateLocale("de-DE,de;q=0.9")).toBe("en");
    expect(negotiateLocale("*")).toBe("en");
    expect(negotiateLocale("")).toBe("en");
    expect(negotiateLocale(null)).toBe("en");
  });

  it("ignores languages refused with q=0 and malformed weights", () => {
    expect(negotiateLocale("fr;q=0, en;q=0.5")).toBe("en");
    expect(negotiateLocale("fr;q=abc, en")).toBe("en");
  });

  it("keeps header order between equal weights", () => {
    expect(negotiateLocale("en, fr")).toBe("en");
    expect(negotiateLocale("fr, en")).toBe("fr");
  });
});

describe("helpers", () => {
  it("recognises supported locales only", () => {
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it("switches to the other language", () => {
    expect(otherLocale("en")).toBe("fr");
    expect(otherLocale("fr")).toBe("en");
  });
});
