import "server-only";
import { getPrisma } from "@plugse/db";
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { magicLink } from "better-auth/plugins/magic-link";
import { urlBase } from "@/lib/ambiente";
import { sendEmail } from "@/lib/email";
import { magicLinkEmail } from "@/modules/core/equipe/emails";

/** O link de acesso vale 15 minutos e é usado uma vez. */
export const MAGIC_LINK_TTL_SECONDS = 15 * 60;

function createAuth() {
  return betterAuth({
    appName: "Plugse",
    baseURL: urlBase(),
    // No preview, o mesmo deploy responde pelo endereço da branch e pelo do commit.
    trustedOrigins: [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
      .filter((host): host is string => Boolean(host))
      .map((host) => `https://${host}`),
    secret: process.env.BETTER_AUTH_SECRET,
    database: prismaAdapter(getPrisma(), { provider: "postgresql" }),
    advanced: { database: { generateId: "uuid" } },
    user: { fields: { image: "avatarUrl" } },
    session: {
      expiresIn: 60 * 60 * 24 * 30,
      updateAge: 60 * 60 * 24,
      additionalFields: {
        activeOrganizationId: { type: "string", required: false, input: false },
      },
    },
    plugins: [
      magicLink({
        expiresIn: MAGIC_LINK_TTL_SECONDS,
        sendMagicLink: async ({ email, url }) => sendEmail(magicLinkEmail(email, url)),
      }),
      nextCookies(), // precisa ser o último: grava o cookie em server actions
    ],
  });
}

type Auth = ReturnType<typeof createAuth>;
const globalForAuth = globalThis as unknown as { plugseAuth?: Auth };

/** Criado na primeira chamada, para o build não precisar de banco nem de segredo. */
export function getAuth(): Auth {
  globalForAuth.plugseAuth ??= createAuth();
  return globalForAuth.plugseAuth;
}
