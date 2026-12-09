import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "fs";
import { tmpdir } from "os";
import { join } from "path";
import { readConfigurationsFromConfigFiles } from "../read-configuration";

describe("Read configurations", () => {
  let projectDir: string;
  let previousCwd: string | undefined;

  beforeEach(() => {
    previousCwd = process.env.CWD;
    projectDir = mkdtempSync(join(tmpdir(), "frontity-read-config-"));
    process.env.CWD = projectDir;
  });

  afterEach(() => {
    process.env.CWD = previousCwd;
    rmSync(projectDir, { recursive: true, force: true });
  });

  it("Should read and return configuration functions based on the name exports", async () => {
    const sites = [
      {
        name: "one",
        mode: "default",
        packages: ["foo", "bar"],
      },
    ];

    // mock-fs does not intercept Jest's dynamic import() on Node 22+, so the
    // fixture has to be a real file. `bar` is intentionally missing.
    const configDir = join(projectDir, "node_modules", "foo");
    mkdirSync(configDir, { recursive: true });
    writeFileSync(
      join(configDir, "frontity.config.js"),
      "module.exports.fooConfig = () => {};\n"
    );

    const configs = await readConfigurationsFromConfigFiles(sites);

    expect(configs).toMatchInlineSnapshot(`
      Object {
        "default": Array [
          Object {
            "fooConfig": [Function],
          },
        ],
        "fooConfig": Array [
          [Function],
        ],
      }
    `);
  });
});
