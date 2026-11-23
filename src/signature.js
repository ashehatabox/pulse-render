import { createHmac, timingSafeEqual } from "node:crypto";

// Requests between Pulse and the worker are signed with a shared secret
// (RENDER_WEBHOOK_SECRET on both sides). The signature covers the timestamp
// and the exact body, so a request can't be replayed later or changed.
// Pulse uses the same scheme (apps/web/src/products/video/render.ts).

export const MAX_AGE_SECONDS = 600;

export function sign(secret, timestamp, body) {
  return "sha256=" + createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

export function signedHeaders(secret, body, now = Date.now()) {
  const timestamp = String(Math.floor(now / 1000));
  return { "x-pulse-timestamp": timestamp, "x-pulse-signature": sign(secret, timestamp, body) };
}

export function verify(secret, timestamp, body, signature, now = Date.now()) {
  if (!secret || !timestamp || !signature) return false;
  const ts = Number(timestamp);
  if (!Number.isFinite(ts) || Math.abs(now / 1000 - ts) > MAX_AGE_SECONDS) return false;
  const expected = Buffer.from(sign(secret, timestamp, body));
  const given = Buffer.from(String(signature));
  return expected.length === given.length && timingSafeEqual(expected, given);
}
