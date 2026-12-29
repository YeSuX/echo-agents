// Run in a trusted release environment. Never print credentials or key material.
import assert from "node:assert/strict"

const publicKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
const secret = process.env.CLERK_SECRET_KEY
assert.ok(publicKey?.startsWith("pk_live_") && secret?.startsWith("sk_live_"), "Expected a production Clerk pair")
assert.ok(Buffer.from(publicKey.slice(8), "base64").toString() === "clerk.rayincare.org$", "Unexpected public instance")

async function readKeys(url, headers = {}) {
  const response = await fetch(url, { headers, redirect: "error", signal: AbortSignal.timeout(15000) })
  assert.ok(response.ok, `Clerk JWKS lookup failed (HTTP ${response.status})`)
  const { keys } = await response.json()
  assert.ok(Array.isArray(keys) && keys.length > 0, "No signing keys available")
  return keys
}

const [frontend, backend] = await Promise.all([
  readKeys("https://clerk.rayincare.org/.well-known/jwks.json"),
  readKeys("https://api.clerk.com/v1/jwks", { Authorization: `Bearer ${secret}` }),
])
assert.ok(frontend.every(key =>
  key.kid && key.n && key.e && backend.some(other =>
    key.kid === other.kid && key.n === other.n && key.e === other.e && key.kty === other.kty,
  ),
), "The configured backend does not match the public Clerk instance")
console.log("PASS supplied Clerk environment matches the public Rayin signing keys")
