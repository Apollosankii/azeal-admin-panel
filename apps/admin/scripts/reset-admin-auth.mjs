/**
 * Reset admin auth via Supabase Admin API (GoTrue-compatible password hash).
 * Usage: node apps/admin/scripts/reset-admin-auth.mjs
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.resolve(__dirname, "../../../.env.local");

function loadEnv(file) {
  const vars = {};
  if (!fs.existsSync(file)) return vars;
  for (const raw of fs.readFileSync(file, "utf8").split("\n")) {
    const line = raw.replace(/\r$/, "");
    if (!line || line.startsWith("#")) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    vars[line.slice(0, eq)] = line.slice(eq + 1).trim();
  }
  return vars;
}

const env = loadEnv(envPath);
const url = env.VITE_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const email = "tevinmokaya@gmail.com";
const password = "password-vrouzer18";
const userId = "e0000000-0000-4000-8000-000000000001";

if (!url || !serviceKey) {
  console.error("Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const headers = {
  apikey: serviceKey,
  Authorization: `Bearer ${serviceKey}`,
  "Content-Type": "application/json",
};

async function adminFetch(pathname, options = {}) {
  const res = await fetch(`${url}${pathname}`, { ...options, headers: { ...headers, ...options.headers } });
  const text = await res.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }
  if (!res.ok) {
    throw new Error(`${res.status} ${pathname}: ${typeof data === "object" ? JSON.stringify(data) : data}`);
  }
  return data;
}

async function main() {
  console.log("Updating admin user via Admin API…");
  const user = await adminFetch(`/auth/v1/admin/users/${userId}`, {
    method: "PUT",
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { name: "Tevin" },
      app_metadata: { role: "admin", provider: "email", providers: ["email"] },
    }),
  });
  console.log("Admin user updated:", user.id, user.email);

  console.log("Verifying password grant with anon key…");
  const anonKey = env.VITE_SUPABASE_ANON_KEY;
  const tokenRes = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const tokenBody = await tokenRes.json();
  if (!tokenRes.ok) {
    console.error("Sign-in test FAILED:", tokenRes.status, tokenBody);
    process.exit(1);
  }
  console.log("Sign-in test OK for user:", tokenBody.user?.id);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
