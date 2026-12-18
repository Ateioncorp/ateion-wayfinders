// Gives a platform role to an existing account, for example the first super admin:
//   npm run user:grant-role -- someone@example.com super_admin
// The person signs up normally first. Staff must then turn on two-step verification.
import { PlatformRole } from "@/generated/prisma/client.js";
import { prisma } from "@/lib/prisma.js";

const [email, role] = process.argv.slice(2);
const roles = Object.values(PlatformRole);

if (!email || !role || !roles.includes(role as PlatformRole)) {
  console.error(`Usage: npm run user:grant-role -- <email> <${roles.join("|")}>`);
  process.exit(1);
}

const user = await prisma.user.findUnique({ where: { email }, select: { id: true } });
if (!user) {
  console.error("No account with that email. Sign up first.");
  process.exit(1);
}

await prisma.$transaction(async (tx) => {
  await tx.userRole.upsert({
    where: { userId_role: { userId: user.id, role: role as PlatformRole } },
    create: { userId: user.id, role: role as PlatformRole },
    update: {},
  });
  await tx.auditLog.create({
    data: {
      action: "role.grant",
      entityType: "user",
      entityId: user.id,
      metadata: { role, via: "script" },
    },
  });
});
console.log(`Granted ${role}.`);
await prisma.$disconnect();
