import { cleanup } from "@/jobs/cleanup.js";
import { prisma } from "@/lib/prisma.js";

const { id } = await prisma.jobRun.create({ data: { jobName: "cleanup" }, select: { id: true } });
try {
  const stats = await cleanup();
  await prisma.jobRun.update({
    where: { id },
    data: { status: "succeeded", finishedAt: new Date(), stats },
  });
  console.log("Deleted", stats);
} catch (error) {
  await prisma.jobRun.update({
    where: { id },
    data: { status: "failed", finishedAt: new Date(), error: String(error).slice(0, 500) },
  });
  process.exitCode = 1;
  console.error(error);
}
await prisma.$disconnect();
