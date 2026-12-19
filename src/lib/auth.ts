import NextAuth from "next-auth";
import type { Provider } from "next-auth/providers";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/prisma";
import { constantTimeEqual } from "@/lib/security";

const e2eEnabled = process.env.E2E_TEST_AUTH === "true" && process.env.NODE_ENV !== "production";
const providers: Provider[] = [GitHub];
if (e2eEnabled) {
  providers.push(Credentials({
    id: "credentials",
    name: "E2E test login",
    credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
    async authorize(credentials) {
      const email = String(credentials?.email ?? "").toLowerCase();
      const password = String(credentials?.password ?? "");
      const expectedPassword = process.env.E2E_TEST_PASSWORD ?? "";
      if (!email || !expectedPassword || !constantTimeEqual(password, expectedPassword)) return null;
      return prisma.user.findUnique({ where: { email } });
    },
  }));
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  providers,
  session: { strategy: e2eEnabled ? "jwt" : "database" },
  pages: { signIn: "/login" },
  callbacks: {
    session({ session, user, token }) {
      if (session.user) session.user.id = user?.id ?? token.sub ?? "";
      return session;
    },
  },
  trustHost: true,
});
