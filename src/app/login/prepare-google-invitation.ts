"use server";

import { rememberJoinIntent } from "@/lib/auth/join-intent";
import { isPlausibleInvitationToken } from "@/lib/auth/invitations";
import { previewJoinLink } from "@/lib/auth/join-status";
import { joinPath } from "@/lib/auth/signup-flow";

export async function prepareGoogleInvitation(token: string, kind: "organization" | "family") {
  if (!isPlausibleInvitationToken(token)) return false;
  if (kind === "organization") {
    if (!await previewJoinLink(token)) return false;
    return rememberJoinIntent(joinPath(token));
  }
  if (kind === "family") return rememberJoinIntent(`/family/accept?token=${encodeURIComponent(token)}`);
  return false;
}
