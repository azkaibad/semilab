// Checks from outside, with the public key only, that Row Level Security
// keeps learners' data private. Run after applying the SQL migration:
//
//   NEXT_PUBLIC_SUPABASE_URL=... NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=... npm run check:rls
//
// (or put both in .env.local). Exits with code 1 if anything is exposed.
import fs from "node:fs";

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]])
      process.env[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
}
loadEnvFile(".env.local");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
if (!url || !key) {
  console.error(
    "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY first.",
  );
  process.exit(2);
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

// A rejected key also answers 401, which would make every check below look
// "blocked". Make sure the key works before trusting any refusal.
const probe = await fetch(`${url}/rest/v1/__semilab_probe__?select=*`, {
  headers,
});
const probeBody = await probe.text();
if (!probeBody.includes("PGRST205")) {
  console.error(
    `The key or URL was not accepted (HTTP ${probe.status}): ${probeBody}`,
  );
  process.exitCode = 2;
} else {
  await checkTables();
}

async function checkTables() {
  const results = [];
  const record = (name, ok, detail) =>
    results.push({ check: name, result: ok ? "OK" : "EXPOSED", detail });

  for (const table of ["progress", "schedules"]) {
    // 1. The table must exist (otherwise the migration was not applied).
    // 2. Reading without signing in must be refused or return nothing.
    const read = await fetch(`${url}/rest/v1/${table}?select=*&limit=5`, {
      headers,
    });
    const body = await read.text();
    if (read.status === 404 && body.includes("PGRST205")) {
      record(
        `${table}: exists`,
        false,
        "table not found: run supabase/migrations/*.sql first",
      );
      continue;
    }
    let rows = null;
    try {
      rows = JSON.parse(body);
    } catch {
      // not JSON: treated as refused
    }
    const readBlocked = !read.ok || (Array.isArray(rows) && rows.length === 0);
    const code =
      rows && !Array.isArray(rows) && rows.code ? `, ${rows.code}` : "";
    record(
      `${table}: anonymous read`,
      readBlocked,
      `HTTP ${read.status}${code}${Array.isArray(rows) ? `, ${rows.length} rows` : ""}`,
    );

    // 3. Writing without signing in must be refused.
    const write = await fetch(`${url}/rest/v1/${table}`, {
      method: "POST",
      headers: { ...headers, Prefer: "return=minimal" },
      body: JSON.stringify({
        user_id: "00000000-0000-0000-0000-000000000000",
        data: {},
      }),
    });
    const writeBody = await write.text();
    const writeCode = writeBody.match(/"code":"([^"]+)"/)?.[1];
    record(
      `${table}: anonymous write`,
      !write.ok,
      `HTTP ${write.status}${writeCode ? `, ${writeCode}` : ""}`,
    );
  }

  console.table(results);
  process.exitCode = results.every((r) => r.result === "OK") ? 0 : 1;
}
