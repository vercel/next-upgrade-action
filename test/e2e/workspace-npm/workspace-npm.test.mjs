import { test } from "node:test";

import {
  assertFailed,
  assertModelRequests,
  assertPrepared,
  describeE2E,
  upgradeTestSetup,
} from "../utils.mjs";

describeE2E("npm workspace app", () => {
  const { upgrade } = upgradeTestSetup({ files: import.meta.dirname });
  const paths = { appPath: "apps/web", installPath: "." };

  test("prepares the upgrade", { timeout: 60_000 }, async (t) => {
    const run = await upgrade({ t, scenario: "happy", ...paths });
    await assertPrepared({ run, manifest: "apps/web/package.json", lockfile: "package-lock.json" });
    assertModelRequests({ run });
  });

  test(
    "refuses a lockfile that still locks the installed version",
    { timeout: 60_000 },
    async (t) => {
      const run = await upgrade({ t, scenario: "stale-lockfile", ...paths });
      await assertFailed({
        run,
        error: /The candidate package-lock\.json does not lock next to 15\.5\.1/u,
      });
      assertModelRequests({ run });
    },
  );
});
