import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

import { createDefaultCategories } from "@/lib/default-categories";
import { prisma } from "@/lib/prisma";

const adapter = PrismaAdapter(
  prisma as unknown as Parameters<typeof PrismaAdapter>[0],
);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter,
  providers: [Google],
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "database",
  },
  callbacks: {
    session({ session, user }) {
      if (session.user) {
        session.user.id = user.id;
      }

      return session;
    },
  },
  events: {
    async createUser({ user }) {
      if (user.id) {
        await createDefaultCategories(user.id);
      }
    },
  },
});
