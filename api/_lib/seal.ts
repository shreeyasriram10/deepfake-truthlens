import { createHmac, timingSafeEqual } from 'node:crypto';

/*
 * A verification ID carries its own proof: issue time (4 bytes), the first 10 bytes of the
 * report hash, and an 8-byte HMAC over both. Checking one needs the secret but no database,
 * and the ID reveals nothing about the media or the person who analysed it.
 */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function base32(b: Uint8Array): string {
  let bits = 0;
  let acc = 0;
  let out = '';
  for (const v of b) {
    acc = (acc << 8) | v;
    bits += 8;
    while (bits >= 5) {
      out += ALPHABET[(acc >> (bits - 5)) & 31];
      bits -= 5;
    }
    acc &= (1 << bits) - 1;
  }
  if (bits) out += ALPHABET[(acc << (5 - bits)) & 31];
  return out;
}

export function unbase32(s: string): Uint8Array | null {
  let bits = 0;
  let acc = 0;
  const out: number[] = [];
  for (const c of s) {
    const v = ALPHABET.indexOf(c);
    if (v < 0) return null;
    acc = (acc << 5) | v;
    bits += 5;
    if (bits >= 8) {
      out.push((acc >> (bits - 8)) & 255);
      bits -= 8;
    }
    acc &= (1 << bits) - 1;
  }
  return Uint8Array.from(out);
}

const mac = (secret: string, body: Uint8Array) => createHmac('sha256', secret).update('truthlens-seal-v1').update(body).digest().subarray(0, 8);

export function issue(secret: string, contentHash: string, at = new Date()): { verificationId: string; issuedAt: string } {
  const secs = Math.floor(+at / 1000);
  const body = Buffer.alloc(14);
  body.writeUInt32BE(secs, 0);
  Buffer.from(contentHash, 'hex').copy(body, 4, 0, 10);
  const id = base32(Buffer.concat([body, mac(secret, body)]));
  return { verificationId: `TL-${id.match(/.{1,4}/g)!.join('-')}`, issuedAt: new Date(secs * 1000).toISOString() };
}

export function verify(secret: string, id: string): { issuedAt: string; hashPrefix: string } | null {
  const raw = unbase32(id.toUpperCase().trim().replace(/^TL-/, '').replace(/[\s-]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'));
  if (!raw || raw.length !== 22) return null;
  const body = Buffer.from(raw.subarray(0, 14));
  if (!timingSafeEqual(mac(secret, body), Buffer.from(raw.subarray(14)))) return null;
  return { issuedAt: new Date(body.readUInt32BE(0) * 1000).toISOString(), hashPrefix: body.subarray(4).toString('hex') };
}
