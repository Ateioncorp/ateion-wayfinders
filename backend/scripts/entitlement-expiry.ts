import { expireEntitlements } from "@/jobs/entitlementExpiry.js";
import { prisma } from "@/lib/prisma.js";

const { id } = await prisma.jobRun.create({
  data: { jobName: "entitlement_expiry" },
  select: { id: true },
});
try {
  const stats = await expireEntitlements();
  await prisma.jobRun.update({
    where: { id },
    data: { status: "succeeded", finishedAt: new Date(), stats },
  });
  console.log("Expired entitlements", stats);
} catch (error) {
  await prisma.jobRun.update({
    where: { id },
    data: { status: "failed", finishedAt: new Date(), error: String(error).slice(0, 500) },
  });
  process.exitCode = 1;
  console.error(error);
}
await prisma.$disconnect();
