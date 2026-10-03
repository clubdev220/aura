import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { reinitialiserLimite, verifierLimite } from "@/lib/rate-limit";

/** Durée de vie maximale d'une session (7 jours). */
const DUREE_SESSION_S = 7 * 24 * 60 * 60;

/** Fenêtre et plafonds des tentatives de connexion. */
const FENETRE_TENTATIVES_MS = 15 * 60 * 1000;
const MAX_TENTATIVES_PAR_COURRIEL = 5;
const MAX_TENTATIVES_PAR_IP = 20;

/** Trop de tentatives de connexion : le code est relu par l'action de connexion. */
export class TropDeTentativesError extends CredentialsSignin {
  code = "trop_de_tentatives";
}

/** Le compte existe mais le membre est désactivé. */
export class CompteDesactiveError extends CredentialsSignin {
  code = "compte_desactive";
}

const identifiantsSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(254)),
  password: z.string().min(1).max(200),
});

function adresseIp(request: Request | undefined): string {
  const enTetes = request?.headers;
  // Derrière un reverse proxy, la dernière entrée de X-Forwarded-For est celle ajoutée par le proxy.
  const xff = enTetes?.get("x-forwarded-for");
  const derniere = xff?.split(",").at(-1)?.trim();
  return derniere || enTetes?.get("x-real-ip") || "inconnue";
}

/**
 * Relit le rôle et le statut de l'utilisateur en base.
 * Retourne null si l'utilisateur n'existe plus ou si son profil de membre est désactivé.
 */
async function utilisateurAutorise(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, membre: { select: { statut: true } } },
  });
  if (!user) return null;
  if (user.membre?.statut === "INACTIF") return null;
  return user;
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt", maxAge: DUREE_SESSION_S },
  pages: {
    signIn: "/connexion",
  },
  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },
      async authorize(credentials, request) {
        const resultat = identifiantsSchema.safeParse(credentials);
        if (!resultat.success) return null;
        const { email, password } = resultat.data;

        // Limitation par IP puis par courriel (les deux compteurs sont incrémentés à chaque tentative).
        const cleIp = `connexion:ip:${adresseIp(request)}`;
        const cleCourriel = `connexion:email:${email}`;
        const parIp = verifierLimite(cleIp, MAX_TENTATIVES_PAR_IP, FENETRE_TENTATIVES_MS);
        const parCourriel = verifierLimite(cleCourriel, MAX_TENTATIVES_PAR_COURRIEL, FENETRE_TENTATIVES_MS);
        if (!parIp.autorise || !parCourriel.autorise) {
          throw new TropDeTentativesError();
        }

        const user = await prisma.user.findFirst({
          where: { email: { equals: email, mode: "insensitive" } },
          include: { membre: { select: { statut: true } } },
        });
        if (!user) return null;

        const passwordValid = await bcrypt.compare(password, user.passwordHash);
        if (!passwordValid) return null;

        if (user.membre?.statut === "INACTIF") {
          throw new CompteDesactiveError();
        }

        reinitialiserLimite(cleCourriel);
        return { id: user.id, email: user.email, role: user.role };
      },
    }),
  ],
  callbacks: {
    async jwt({ token }) {
      // Revalidation à chaque lecture de la session : un admin rétrogradé ou un membre
      // désactivé perd immédiatement ses droits, sans attendre l'expiration du JWT.
      // (Le proxy tourne sur le runtime Node.js en Next 16, Prisma y est donc utilisable.)
      if (!token.sub) return null;
      const user = await utilisateurAutorise(token.sub);
      if (!user) return null;
      token.role = user.role;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as "ADMIN" | "MEMBRE";
      }
      return session;
    },
  },
});
