/**
 * Real browser WebCrypto engine mirroring com.officevpn.security.EncryptionUtil.
 * Uses RSA-OAEP-2048 (SHA-256), AES-256-GCM (12-byte random IV, 128-bit tag),
 * and salted SHA-256 password hashing.
 */

export interface EncryptedResult {
  ivBase64: string;
  ciphertextBase64: string;
  sha256DigestHex: string;
  wireFrame: string;
}

export interface HandshakeBundle {
  serverPublicKeyBase64: string;
  wrappedAesKeyBase64: string;
  aesKeyFingerprint: string;
  challengeIvBase64: string;
  challengeCipherBase64: string;
  sessionKey: CryptoKey;
  serverKeyPair: CryptoKeyPair;
  durationMs: number;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(data: Uint8Array | string): Promise<string> {
  const raw = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const hash = await crypto.subtle.digest('SHA-256', toArrayBuffer(raw));
  return bytesToHex(new Uint8Array(hash));
}

export function generateSaltBase64(): string {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return bytesToBase64(salt);
}

export async function hashPasswordSalted(password: string, saltBase64: string): Promise<string> {
  const saltBytes = base64ToBytes(saltBase64);
  const pwdBytes = new TextEncoder().encode(password);
  const combined = new Uint8Array(saltBytes.length + pwdBytes.length);
  combined.set(saltBytes, 0);
  combined.set(pwdBytes, saltBytes.length);
  const digest = await crypto.subtle.digest('SHA-256', toArrayBuffer(combined));
  return bytesToBase64(new Uint8Array(digest));
}

export async function performRsaAesHandshake(): Promise<HandshakeBundle> {
  const start = performance.now();

  // Step 1: Server RSA-2048 key pair
  const serverKeyPair = await crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: 'SHA-256',
    },
    true,
    ['encrypt', 'decrypt']
  );

  const spki = await crypto.subtle.exportKey('spki', serverKeyPair.publicKey);
  const serverPublicKeyBase64 = bytesToBase64(new Uint8Array(spki));

  // Step 2: Client generates AES-256-GCM session key and wraps it with Server RSA public key
  const sessionKey = await crypto.subtle.generateKey(
    { name: 'AES-GCM', length: 256 },
    true,
    ['encrypt', 'decrypt']
  );
  const rawAes = new Uint8Array(await crypto.subtle.exportKey('raw', sessionKey));
  const wrappedBuffer = await crypto.subtle.encrypt(
    { name: 'RSA-OAEP' },
    serverKeyPair.publicKey,
    toArrayBuffer(rawAes)
  );
  const wrappedAesKeyBase64 = bytesToBase64(new Uint8Array(wrappedBuffer));
  const aesKeyFingerprint = (await sha256Hex(rawAes)).slice(0, 16);

  // Step 3: Server unwraps AES key & encrypts random nonce challenge
  const nonce = generateSaltBase64();
  const challenge = await encryptAesGcm('CHALLENGE', 'SERVER', 'CLIENT', nonce, sessionKey);

  const durationMs = Math.round(performance.now() - start);
  return {
    serverPublicKeyBase64,
    wrappedAesKeyBase64,
    aesKeyFingerprint,
    challengeIvBase64: challenge.ivBase64,
    challengeCipherBase64: challenge.ciphertextBase64,
    sessionKey,
    serverKeyPair,
    durationMs,
  };
}

export async function generateAesKeyOnly(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt']);
}

export async function encryptAesGcm(
  type: string,
  sender: string,
  target: string,
  plaintext: string,
  key: CryptoKey
): Promise<EncryptedResult> {
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(plaintext);

  const cipherBuf = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), tagLength: 128 },
    key,
    toArrayBuffer(encoded)
  );
  const cipherBytes = new Uint8Array(cipherBuf);
  const ivBase64 = bytesToBase64(iv);
  const ciphertextBase64 = bytesToBase64(cipherBytes);
  const sha256DigestHex = await sha256Hex(cipherBytes);

  const encSender = bytesToBase64(new TextEncoder().encode(sender));
  const encTarget = bytesToBase64(new TextEncoder().encode(target));
  const wireFrame = [type, encSender, encTarget, ivBase64, ciphertextBase64, sha256DigestHex, Date.now()].join('|');

  return { ivBase64, ciphertextBase64, sha256DigestHex, wireFrame };
}

export async function decryptAesGcm(
  ivBase64: string,
  ciphertextBase64: string,
  key: CryptoKey
): Promise<string> {
  const iv = base64ToBytes(ivBase64);
  const cipher = base64ToBytes(ciphertextBase64);
  const plainBuf = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv), tagLength: 128 },
    key,
    toArrayBuffer(cipher)
  );
  return new TextDecoder().decode(plainBuf);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
