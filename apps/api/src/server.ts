import { env } from "./config";
import { logger } from "./lib/logger";
import { prisma } from "./lib/prisma";
import app from "./app";

const server = app.listen(env.PORT, () => logger.info(`API listening on ${env.PORT}`));

const shutdown = async (sig: string) => {
  logger.info(`${sig} received, shutting down`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000);
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

export default app;