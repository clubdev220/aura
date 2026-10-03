import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { Role } from "@/lib/permissions";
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
    select: {
      id: true,
      role: true,
      doitChangerMotDePasse: true,
      motDePasseModifieLe: true,
      membre: { select: { statut: true } },
    },
  });
  if (!user) return null;
  if (user.membre && user.membre.statut !== "ACTIF") return null;
  return user;
}

/** Empreinte de la date du dernier changement de mot de passe (0 si jamais changé). */
function versionMotDePasse(modifieLe: Date | null): number {
  return modifieLe?.getTime() ?? 0;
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

        if (user.membre && user.membre.statut !== "ACTIF") {
          throw new CompteDesactiveError();
        }

        reinitialiserLimite(cleCourriel);
        return {
          id: user.id,
          email: user.email,
          role: user.role,
          versionMotDePasse: versionMotDePasse(user.motDePasseModifieLe),
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      // Revalidation à chaque lecture de la session : un admin rétrogradé ou un membre
      // désactivé perd immédiatement ses droits, sans attendre l'expiration du JWT.
      // (Le proxy tourne sur le runtime Node.js en Next 16, Prisma y est donc utilisable.)
      if (!token.sub) return null;
      if (user) token.versionMotDePasse = user.versionMotDePasse;
      const autorise = await utilisateurAutorise(token.sub);
      if (!autorise) return null;
      // Un changement ou une réinitialisation du mot de passe invalide toutes les sessions ouvertes avant.
      if ((token.versionMotDePasse ?? 0) !== versionMotDePasse(autorise.motDePasseModifieLe)) return null;
      token.role = autorise.role;
      token.doitChangerMotDePasse = autorise.doitChangerMotDePasse;
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub as string;
        session.user.role = token.role as Role;
        session.user.doitChangerMotDePasse = token.doitChangerMotDePasse === true;
      }
      return session;
    },
  },
});
