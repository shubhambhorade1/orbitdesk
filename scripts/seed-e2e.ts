import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  for (const [email, name] of [["owner@orbitdesk.test", "OrbitDesk Owner"], ["member@orbitdesk.test", "OrbitDesk Member"]] as const) {
    await prisma.user.upsert({ where: { email }, update: { name }, create: { email, name, emailVerified: new Date() } });
  }
  const outsider = await prisma.user.upsert({ where: { email: "outsider@orbitdesk.test" }, update: { name: "Workspace Outsider" }, create: { email: "outsider@orbitdesk.test", name: "Workspace Outsider", emailVerified: new Date() } });
  const isolatedWorkspace = await prisma.workspace.upsert({ where: { slug: "isolated-workspace" }, update: {}, create: { name: "Isolated workspace", slug: "isolated-workspace", memberships: { create: { userId: outsider.id, role: "OWNER" } } } });
  await prisma.issue.upsert({ where: { workspaceId_key: { workspaceId: isolatedWorkspace.id, key: "ISO-001" } }, update: {}, create: { workspaceId: isolatedWorkspace.id, key: "ISO-001", title: "Private workspace issue", reporterId: outsider.id } });
  console.log("Seeded owner@orbitdesk.test and member@orbitdesk.test for local e2e.");
}

main().finally(() => prisma.$disconnect());
