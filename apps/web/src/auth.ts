import NextAuth from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma, type Role } from '@aranya/db';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(4),
});

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: 'jwt' },
  pages: { signIn: '/login' },
  providers: [
    Credentials({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const user = await prisma.user.findUnique({
          where: { email: parsed.data.email },
          include: { roles: { include: { branch: true } } },
        });
        if (!user || !user.active || user.roles.length === 0) return null;

        const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!valid) return null;

        const defaultRole = user.roles.find((r) => r.branch.isDefault) ?? user.roles[0];

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          companyId: user.companyId,
          branchId: defaultRole.branchId,
          role: defaultRole.role,
        } as any;
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.companyId = (user as any).companyId;
        token.branchId = (user as any).branchId;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = token.id as string;
        (session.user as any).companyId = token.companyId as string;
        (session.user as any).branchId = token.branchId as string;
        (session.user as any).role = token.role as Role;
      }
      return session;
    },
  },
});
