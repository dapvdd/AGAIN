import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "./env";

/**
 * One client per request. A save touches several modules (the session check,
 * the pillars, the insert) and each one used to build its own client, which
 * also meant its own auth round trip. `cache` keeps them on the same client for
 * the life of one render or action.
 */
export const createSupabaseServerClient = cache(
  async (): Promise<SupabaseClient> => {
    const { url, anonKey } = requireSupabaseEnv();
    const cookieStore = await cookies();

    return createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            // Called from a Server Component: cookie writes are only allowed in
            // Server Actions and Route Handlers. The proxy handles refresh in
            // that case.
          }
        },
      },
    });
  },
);
