import { signedHeaders } from "./signature.js";

// Talking to Pulse. The worker never holds database keys: it asks Pulse for a
// manifest (the spec, download links for the media, upload links for the
// results), uploads with those short-lived links, then reports back.

async function postSigned(url, payload, secret, fetchImpl) {
  const body = JSON.stringify(payload);
  const res = await fetchImpl(url, { method: "POST", headers: { "content-type": "application/json", ...signedHeaders(secret, body) }, body });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    // keep text for the error
  }
  if (!res.ok) throw new Error(`Pulse answered ${res.status}: ${(json && json.error) || text.slice(0, 300)}`);
  return json;
}

/**
 * Manifest shape:
 * { spec, media: { [id]: url }, uploads: { video: url, poster: url, sheet: url } }
 * Upload links are Supabase signed upload URLs (PUT the file body).
 */
export async function fetchManifest(manifestUrl, renderId, secret, fetchImpl = fetch) {
  const m = await postSigned(manifestUrl, { renderId }, secret, fetchImpl);
  // A render uploads one video; preparing footage uploads each cleaned clip (f0, f0-sheet, …) instead.
  const prepare = m?.spec?.template === "prepare-footage";
  const media = (m?.spec?.media ?? []).map((x) => x && x.id).filter(Boolean);
  // Measuring a reference video (E20) uploads nothing: only numbers come back.
  const measure = m?.spec?.template === "measure-reference";
  const ok = measure ? media.length > 0 : prepare ? media.length > 0 && media.every((id) => m.uploads?.[id]) : Boolean(m?.uploads?.video);
  if (!m || !m.spec || !ok) throw new Error("Pulse sent an incomplete manifest.");
  return m;
}

export async function upload(url, bytes, contentType, fetchImpl = fetch) {
  const res = await fetchImpl(url, { method: "PUT", headers: { "content-type": contentType, "x-upsert": "true" }, body: bytes });
  if (!res.ok) throw new Error(`Upload failed (HTTP ${res.status}): ${(await res.text()).slice(0, 300)}`);
}

export async function report(callbackUrl, payload, secret, fetchImpl = fetch) {
  return postSigned(callbackUrl, payload, secret, fetchImpl);
}
