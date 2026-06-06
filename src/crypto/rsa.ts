import type { AppKeyPair, CryptoResult, EncryptedNote, EncryptedPayload } from './types';

// RSA-OAEP with SHA-256 and a 2048-bit key can encrypt at most 190 bytes of plaintext.
const RSA_MAX_BYTES = 190;

function bufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBuffer(b64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(b64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function generateKeyPair(): Promise<AppKeyPair> {
  const keyPair = await globalThis.crypto.subtle.generateKey(
    {
      name: 'RSA-OAEP',
      modulusLength: 2048,
      publicExponent: new Uint8Array([0x01, 0x00, 0x01]), // 65537
      hash: 'SHA-256',
    },
    false,
    ['encrypt', 'decrypt']
  );
  return { publicKey: keyPair.publicKey, privateKey: keyPair.privateKey };
}

export async function encryptString(
  plaintext: string,
  publicKey: CryptoKey
): Promise<CryptoResult<EncryptedPayload>> {
  try {
    const encoded = new TextEncoder().encode(plaintext);
    if (encoded.byteLength > RSA_MAX_BYTES) {
      return { ok: false, error: `Text exceeds RSA limit (${RSA_MAX_BYTES} bytes). Got ${encoded.byteLength} bytes.` };
    }
    const ciphertextBuffer = await globalThis.crypto.subtle.encrypt(
      { name: 'RSA-OAEP' },
      publicKey,
      encoded
    );
    return { ok: true, value: { ciphertext: bufferToBase64(ciphertextBuffer) } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Encryption failed' };
  }
}

export async function decryptString(
  payload: EncryptedPayload,
  privateKey: CryptoKey
): Promise<CryptoResult<string>> {
  try {
    const ciphertextBytes = base64ToBuffer(payload.ciphertext);
    const plaintextBuffer = await globalThis.crypto.subtle.decrypt(
      { name: 'RSA-OAEP' },
      privateKey,
      ciphertextBytes
    );
    return { ok: true, value: new TextDecoder().decode(plaintextBuffer) };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Decryption failed' };
  }
}

export async function encryptNoteFields(
  title: string,
  content: string,
  publicKey: CryptoKey
): Promise<CryptoResult<{ encryptedTitle: EncryptedPayload; encryptedContent: EncryptedPayload }>> {
  const titleResult = await encryptString(title, publicKey);
  if (!titleResult.ok) return titleResult;

  const contentResult = await encryptString(content, publicKey);
  if (!contentResult.ok) return contentResult;

  return {
    ok: true,
    value: {
      encryptedTitle: titleResult.value,
      encryptedContent: contentResult.value,
    },
  };
}

export async function decryptNoteFields(
  encryptedTitle: EncryptedPayload,
  encryptedContent: EncryptedPayload,
  privateKey: CryptoKey
): Promise<CryptoResult<{ title: string; content: string }>> {
  const titleResult = await decryptString(encryptedTitle, privateKey);
  if (!titleResult.ok) return titleResult;

  const contentResult = await decryptString(encryptedContent, privateKey);
  if (!contentResult.ok) return contentResult;

  return {
    ok: true,
    value: { title: titleResult.value, content: contentResult.value },
  };
}
