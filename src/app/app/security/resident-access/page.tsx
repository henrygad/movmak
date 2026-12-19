import { redirect } from "next/navigation";
import { requireActiveMembership } from "@/lib/auth/dal";

export default async function ResidentAccessPage() {
  await requireActiveMembership(["security"]);
  redirect("/app/security/scan");
}
