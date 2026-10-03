"use server";

import { redirect } from "next/navigation";
import { TYPES_ANNONCE, verifierDesabonnement } from "@/lib/notifications";
import { prisma } from "@/lib/prisma";

export async function desabonnerAction(formData: FormData) {
  const m = String(formData.get("m") ?? "");
  const t = String(formData.get("t") ?? "");
  const s = String(formData.get("s") ?? "");
  if (!/^[a-z0-9]{10,40}$/i.test(m) || !verifierDesabonnement(m, t, s)) redirect("/desabonnement");
  await prisma.membre.updateMany({ where: { id: m }, data: { [TYPES_ANNONCE[t].champ]: false } });
  redirect(`/desabonnement?${new URLSearchParams({ m, t, s, fait: "1" })}`);
}
