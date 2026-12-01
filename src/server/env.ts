import "server-only";

/**
 * Environment variables are read when first used, never at import time, so
 * `npm run build` works in CI without any secrets.
 */
function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See .env.example.`);
  }
  return value;
}

export const env = {
  databaseUrl: () => required("DATABASE_URL"),
  googleClientId: () => process.env.GOOGLE_CLIENT_ID ?? "",
  googleClientSecret: () => process.env.GOOGLE_CLIENT_SECRET ?? "",
  /** Set ONLY in Vercel's "Preview" environment (ADR 0007). */
  previewLoginPassword: () => process.env.PREVIEW_LOGIN_PASSWORD ?? "",
};

export const isGoogleConfigured = () =>
  Boolean(env.googleClientId() && env.googleClientSecret());

export const isPreviewLoginEnabled = () => env.previewLoginPassword().length > 0;
