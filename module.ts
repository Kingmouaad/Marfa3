import { module } from "@prisma/composer";
import { generatedParam } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";

import { appContract } from "./src/prisma/composer.ts";
import app from "./service.ts";

export default module("mrfa3", ({ provision }) => {
  const database = provision(
    postgres({
      name: "database",
      contract: appContract,
      config: "./prisma.config.ts",
    }),
    { id: "database" },
  );

  provision(app, {
    deps: { database },
    // Generated on first deploy, then stable, so redeploys keep users signed in.
    input: { authSecret: generatedParam() },
  });
});
