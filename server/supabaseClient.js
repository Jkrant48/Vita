import { createClient } from "@supabase/supabase-js";

let supabase;

function configurationError(message) {
  const error = new Error(message);
  error.code = "SUPABASE_CONFIG_ERROR";
  return error;
}

export function getSupabaseClient() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey =
    process.env.SUPABASEE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl) {
    throw configurationError("SUPABASE_URL is not configured.");
  }
  if (!serviceRoleKey) {
    throw configurationError(
      "SUPABASEE_SERVICE_ROLE_KEY is not configured.",
    );
  }

  if (!supabase) {
    supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    });
  }

  return supabase;
}

export function getStorageBucketName() {
  const bucketName = process.env.SUPABASE_STORAGE_BUCKET;
  if (!bucketName) {
    throw configurationError("SUPABASE_STORAGE_BUCKET is not configured.");
  }
  return bucketName;
}
