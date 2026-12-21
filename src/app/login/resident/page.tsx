import { RolePhoneLoginPage } from "../role-phone-login-page";
export default async function ResidentLoginPage({ searchParams }: { searchParams: Promise<{ error?: string; recovery?: string }> }) { const params = await searchParams; return <RolePhoneLoginPage role="host" error={params.error} recovery={params.recovery} />; }
