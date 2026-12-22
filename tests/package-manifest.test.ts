import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const manifest = JSON.parse(
  readFileSync(join(process.cwd(), "package.json"), "utf8")
) as {
  scripts: Record<string, string>;
  exports: Record<string, string | Record<string, Record<string, string>>>;
};

describe("package manifest", () => {
  it("builds before packing and runs nothing on the installer's machine", () => {
    expect(manifest.scripts["prepack"]).toBe("npm run build");
    expect(manifest.scripts).not.toHaveProperty("preinstall");
    expect(manifest.scripts).not.toHaveProperty("install");
    expect(manifest.scripts).not.toHaveProperty("postinstall");
  });

  it("points every export at a built file", () => {
    for (const entry of [".", "./react"]) {
      const conditions = manifest.exports[entry] as Record<
        string,
        Record<string, string>
      >;
      for (const condition of ["import", "require"]) {
        for (const target of Object.values(conditions[condition] ?? {})) {
          expect(existsSync(join(process.cwd(), target)), target).toBe(true);
        }
      }
      expect(conditions["require"]?.["types"]).toMatch(/\.d\.cts$/);
    }
  });
});
