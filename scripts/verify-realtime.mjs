import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const email = process.env.MOVMAK_E2E_ADMIN_EMAIL ?? process.env.MOVMAK_E2E_EMAIL;
const password = process.env.MOVMAK_E2E_ADMIN_PASSWORD ?? process.env.MOVMAK_E2E_PASSWORD;

if (!url || !publishableKey || !email || !password) {
  throw new Error("Required test environment variables are missing.");
}

const client = createClient(url, publishableKey);
const login = await client.auth.signInWithPassword({ email, password });
if (login.error) throw new Error("Test admin login failed.");

const query = await client
  .from("organization_live_state")
  .select("organization_id,revision")
  .limit(1);
if (query.error) throw new Error(`Realtime state query failed: ${query.error.message}`);

const channel = client.channel(`realtime-check-${crypto.randomUUID()}`);
const subscriptionStatus = await Promise.race([
  new Promise((resolve) => channel.subscribe(resolve)),
  new Promise((resolve) => setTimeout(() => resolve("TIMED_OUT"), 12_000)),
]);

console.log(JSON.stringify({
  visibleRows: query.data.length,
  subscriptionStatus,
}));

await client.removeChannel(channel);
await client.auth.signOut();

if (subscriptionStatus !== "SUBSCRIBED") process.exitCode = 1;
