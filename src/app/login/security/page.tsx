import { RolePhoneLoginPage } from "../role-phone-login-page";
export default async function SecurityLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) { return <RolePhoneLoginPage role="security" error={(await searchParams).error} />; }
