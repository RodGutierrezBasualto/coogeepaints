/**
 * Admin login.
 *
 * Set ADMIN_USER (default "tonya"), ADMIN_PASSWORD and optionally SESSION_SECRET on the host (Cloudflare → Worker →
 * Settings → Variables and Secrets), or in a git-ignored .env file for local testing (see .env.example).
 * There is no built-in password: logins are refused until ADMIN_PASSWORD is set.
 *
 * Read through functions (not at import time) because Cloudflare only provides its settings while handling a request.
 */
import { env } from './lib/env';

export function adminConfig() {
  return {
    username: env('ADMIN_USER') ?? 'tonya',
    password: env('ADMIN_PASSWORD') ?? '',
    /** True when a real password has been set on the host. */
    passwordFromEnv: !!env('ADMIN_PASSWORD'),
    /** How long a login lasts (Tonya mostly uses her phone, so stay logged in for a month). */
    sessionDays: 30,
  };
}

/** Logins are switched off until a password is set. */
export const loginDisabled = () => !adminConfig().passwordFromEnv;
