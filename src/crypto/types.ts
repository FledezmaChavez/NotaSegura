export type AppKeyPair = {
  publicKey: CryptoKey;
  privateKey: CryptoKey;
};

export type EncryptedPayload = {
  ciphertext: string; // Base64-encoded RSA-OAEP ciphertext
};

export type EncryptedNote = {
  id: string;
  encryptedTitle: EncryptedPayload;
  encryptedContent: EncryptedPayload;
  createdAt: number;
  updatedAt: number;
};

export type Note = {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
};

export type CryptoResult<T> = { ok: true; value: T } | { ok: false; error: string };
