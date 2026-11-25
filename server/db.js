import pg from "pg";

const { Pool } = pg;
let pool;

function configurationError(message) {
  const error = new Error(message);
  error.code = "SUPABASE_CONFIG_ERROR";
  return error;
}

function getPoolConfig(connectionString) {
  let url;
  try {
    url = new URL(connectionString);
  } catch {
    throw configurationError(
      "SUPABASE_DB_URL must be a valid PostgreSQL connection URI. URL-encode special characters in its password.",
    );
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw configurationError(
      "SUPABASE_DB_URL must use the postgres or postgresql protocol.",
    );
  }

  return {
    host: url.hostname,
    port: Number(url.port) || 5432,
    database: decodeURIComponent(url.pathname.slice(1)),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10000,
  };
}

export function getPool() {
  const connectionString = process.env.SUPABASE_DB_URL;
  if (!connectionString) {
    throw configurationError("SUPABASE_DB_URL is not configured.");
  }

  if (!pool) {
    const config = getPoolConfig(connectionString);
    if (
      !config.host.endsWith(".pooler.supabase.com") &&
      !(config.host.startsWith("db.") && config.host.endsWith(".supabase.co"))
    ) {
      throw configurationError(
        "SUPABASE_DB_URL has an unexpected host. Check the Supabase URI format and URL-encode special characters in its password.",
      );
    }
    pool = new Pool(config);
  }

  return pool;
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = undefined;
  }
}
