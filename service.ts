import { isSecretString, type SecretString } from "@prisma/composer";
import nextjs from "@prisma/composer/nextjs";
import { compute } from "@prisma/composer-prisma-cloud";
import { postgres } from "@prisma/composer-prisma-cloud/orm";
import { z } from "zod";

import { appContract } from "./src/prisma/composer.ts";

export default compute({
  name: "app",
  deps: {
    database: postgres(appContract),
  },
  input: z.object({
    authSecret: z.custom<SecretString>(isSecretString, "must be bound to a secret"),
  }),
  build: nextjs({ module: import.meta.url, appDir: "." }),
});
