/**
 * Lifetime of a server-side session (`session:<id>` in Redis), in seconds. Every authenticated request slides it
 * forward by this amount.
 *
 * Keep it at least as long as the access token (`JWT_EXPIRES_IN`, 1h): while a JWT is still valid its session must
 * still exist, otherwise clients that only check the JWT `exp` keep sending a token the server rejects with 401.
 */
export const SESSION_TTL_SECONDS = 3600;
