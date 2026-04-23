import { cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const LEGACY_USER_ID_COOKIE = "wejudge_uid";

export async function resolveCurrentUserId(): Promise<string | null> {
  const session = await auth();
  const sessionUserId = session?.user?.id;
  if (sessionUserId) return sessionUserId;

  const cookieStore = await cookies();
  const legacyUserId = cookieStore.get(LEGACY_USER_ID_COOKIE)?.value;
  if (!legacyUserId) return null;

  const user = await prisma.user.findUnique({
    where: { id: legacyUserId },
    select: { id: true },
  });
  return user?.id || null;
}

export const legacyUserIdCookieName = LEGACY_USER_ID_COOKIE;
