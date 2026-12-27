import { runLinkHealth } from "@/jobs/linkHealth.js";
import type { Prisma } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";

const { id } = await prisma.jobRun.create({
  data: { jobName: "link_health" },
  select: { id: true },
});
try {
  const stats = await runLinkHealth();
  await prisma.jobRun.update({
    where: { id },
    data: { status: "succeeded", finishedAt: new Date(), stats: stats as unknown as Prisma.InputJsonValue },
  });
  console.log("Link health", stats);
} catch (error) {
  await prisma.jobRun.update({
    where: { id },
    data: { status: "failed", finishedAt: new Date(), error: String(error).slice(0, 500) },
  });
  process.exitCode = 1;
  console.error(error);
}
await prisma.$disconnect();
