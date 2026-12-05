import { describe, expect, it } from "vitest";
import { newestBuild } from "./image-tags.mjs";

describe("newestBuild", () => {
  it("picks the highest run number, not the last or the highest sha", () => {
    expect(newestBuild(["main-9-fffffff", "main-12-0000000", "main-10-aaaaaaa"])).toEqual({
      tag: "main-12-0000000",
      run: 12,
      sha: "0000000",
    });
  });

  it("ignores tags CI did not make", () => {
    expect(newestBuild(["latest", "main-3-abc", "pr-99-abcdef0", "main-2-abcdef0"])?.tag).toBe(
      "main-2-abcdef0",
    );
  });

  it("is null when there is no build", () => {
    expect(newestBuild([])).toBeNull();
    expect(newestBuild(["latest"])).toBeNull();
  });
});
