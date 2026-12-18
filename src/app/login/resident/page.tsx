import { RolePhoneLoginPage } from "../role-phone-login-page";
export default async function ResidentLoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) { return <RolePhoneLoginPage role="host" error={(await searchParams).error} />; }
