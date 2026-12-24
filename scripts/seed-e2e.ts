import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  const owner = await prisma.user.upsert({ where: { email: "owner@orbitdesk.test" }, update: { name: "OrbitDesk Owner" }, create: { email: "owner@orbitdesk.test", name: "OrbitDesk Owner", emailVerified: new Date() } });
  const member = await prisma.user.upsert({ where: { email: "member@orbitdesk.test" }, update: { name: "OrbitDesk Member" }, create: { email: "member@orbitdesk.test", name: "OrbitDesk Member", emailVerified: new Date() } });
  const outsider = await prisma.user.upsert({ where: { email: "outsider@orbitdesk.test" }, update: { name: "Workspace Outsider" }, create: { email: "outsider@orbitdesk.test", name: "Workspace Outsider", emailVerified: new Date() } });

  await prisma.workspace.deleteMany({ where: { memberships: { some: { userId: { in: [owner.id, member.id, outsider.id] } } } } });
  const isolatedWorkspace = await prisma.workspace.create({ data: { name: "Isolated workspace", slug: "isolated-workspace", memberships: { create: { userId: outsider.id, role: "OWNER" } } } });
  await prisma.issue.create({ data: { workspaceId: isolatedWorkspace.id, key: "ISO-001", title: "Private workspace issue", reporterId: outsider.id } });
  console.log("Seeded owner@orbitdesk.test and member@orbitdesk.test for local e2e.");
}

main().finally(() => prisma.$disconnect());
