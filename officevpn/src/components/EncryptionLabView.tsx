import { useState } from 'react';
import { KeyRound, Lock, ShieldAlert, ShieldCheck, Unlock } from 'lucide-react';
import {
  decryptAesGcm,
  encryptAesGcm,
  generateAesKeyOnly,
  generateSaltBase64,
  hashPasswordSalted,
} from '../lib/cryptoEngine';

export function EncryptionLabView() {
  const [plaintext, setPlaintext] = useState('Q4 payroll summary attached — restrict to Finance subnet 10.8.0.12.');
  const [aesKey, setAesKey] = useState<CryptoKey | null>(null);
  const [iv, setIv] = useState('');
  const [ciphertext, setCiphertext] = useState('');
  const [digest, setDigest] = useState('');
  const [tamperCipher, setTamperCipher] = useState('');
  const [decryptStatus, setDecryptStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const [rawPassword, setRawPassword] = useState('Office@2026');
  const [salt, setSalt] = useState('T2ZmaWNlVlBOU2FsdDAxIQ==');
  const [hashedPwd, setHashedPwd] = useState('');

  const handleEncrypt = async () => {
    const key = aesKey ?? (await generateAesKeyOnly());
    setAesKey(key);
    const result = await encryptAesGcm('MSG', 'aarav.sharma', 'priya.nair', plaintext, key);
    setIv(result.ivBase64);
    setCiphertext(result.ciphertextBase64);
    setTamperCipher(result.ciphertextBase64);
    setDigest(result.sha256DigestHex);
    setDecryptStatus(null);
  };

  const handleDecrypt = async () => {
    if (!aesKey || !iv || !tamperCipher) return;
    try {
      const recovered = await decryptAesGcm(iv, tamperCipher, aesKey);
      setDecryptStatus({ ok: true, text: recovered });
    } catch {
      setDecryptStatus({
        ok: false,
        text: 'AEADBadTagException equivalent: Ciphertext or IV was tampered with; GCM rejected decryption.',
      });
    }
  };

  const handleFlipByte = () => {
    if (!tamperCipher) return;
    const chars = tamperCipher.split('');
    const idx = Math.floor(chars.length / 2);
    chars[idx] = chars[idx] === 'A' ? 'B' : 'A';
    setTamperCipher(chars.join(''));
    setDecryptStatus(null);
  };

  const handleHashPassword = async (newSalt?: boolean) => {
    const s = newSalt ? generateSaltBase64() : salt;
    setSalt(s);
    const hash = await hashPasswordSalted(rawPassword, s);
    setHashedPwd(hash);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">AES-256-GCM Authenticated Encryption</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Demonstrates the exact algorithm in{' '}
              <span className="font-mono text-xs text-slate-700">EncryptionUtil.encryptAesGcm()</span> — each packet uses a
              fresh 12-byte random IV and 128-bit authentication tag.
            </p>
          </div>
          <button
            type="button"
            onClick={handleEncrypt}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
          >
            <Lock className="w-4 h-4" />
            Encrypt Payload
          </button>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="lab-plain">
            Plaintext Input
          </label>
          <textarea
            id="lab-plain"
            rows={2}
            value={plaintext}
            onChange={(e) => setPlaintext(e.target.value)}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="space-y-3">
            <div>
              <div className="text-xs font-medium text-slate-600 mb-1">Random 12-byte IV (Base64)</div>
              <div className="font-mono text-xs bg-slate-900 text-slate-200 rounded-md p-2.5 min-h-[38px] break-all">
                {iv || 'Click "Encrypt Payload" to generate an IV.'}
              </div>
            </div>
            <div>
              <div className="text-xs font-medium text-slate-600 mb-1">SHA-256 Digest (hex)</div>
              <div className="font-mono text-xs bg-slate-900 text-slate-200 rounded-md p-2.5 min-h-[38px] break-all">
                {digest || '—'}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600" htmlFor="lab-cipher">
                Ciphertext + Auth Tag (Editable to test tamper detection)
              </label>
              {ciphertext && (
                <button
                  type="button"
                  onClick={handleFlipByte}
                  className="text-xs font-medium text-amber-700 hover:text-amber-800 whitespace-nowrap"
                >
                  Tamper 1 Byte
                </button>
              )}
            </div>
            <textarea
              id="lab-cipher"
              rows={3}
              value={tamperCipher}
              onChange={(e) => setTamperCipher(e.target.value)}
              placeholder="Base64 ciphertext will appear here..."
              className="w-full px-3 py-2 font-mono text-xs bg-slate-900 text-slate-100 border border-slate-700 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleDecrypt}
                disabled={!tamperCipher}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
              >
                <Unlock className="w-3.5 h-3.5" />
                Decrypt & Verify Tag
              </button>
            </div>
          </div>
        </div>

        {decryptStatus && (
          <div
            className={`flex items-start gap-2 p-3 rounded-md border text-sm ${
              decryptStatus.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            {decryptStatus.ok ? (
              <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-emerald-700" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-700" />
            )}
            <span>{decryptStatus.text}</span>
          </div>
        )}
      </section>

      <section className="bg-white border border-slate-200 rounded-lg p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Salted SHA-256 Password Hashing</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Mirrors <span className="font-mono text-xs text-slate-700">EncryptionUtil.hashPassword()</span> used before
            storing credentials in the MySQL <span className="font-mono text-xs text-slate-700">users</span> table.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="hash-pwd">
              Password
            </label>
            <input
              id="hash-pwd"
              type="text"
              value={rawPassword}
              onChange={(e) => setRawPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1" htmlFor="hash-salt">
              16-byte Salt (Base64)
            </label>
            <input
              id="hash-salt"
              type="text"
              value={salt}
              onChange={(e) => setSalt(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleHashPassword(false)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
          >
            <KeyRound className="w-4 h-4" />
            Compute Hash
          </button>
          <button
            type="button"
            onClick={() => handleHashPassword(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            Generate New Salt & Hash
          </button>
        </div>

        <div>
          <div className="text-xs font-medium text-slate-600 mb-1">
            Result stored in MySQL (<span className="font-mono">users.password_hash</span>)
          </div>
          <div className="font-mono text-xs bg-slate-900 text-slate-200 rounded-md p-2.5 min-h-[38px] break-all">
            {hashedPwd || 'Click "Compute Hash" to generate Base64(SHA-256(salt || password)).'}
          </div>
        </div>
      </section>
    </div>
  );
}
