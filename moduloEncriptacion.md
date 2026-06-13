# Plan: Módulo de Encriptación RSA para NotaSegura

## Contexto

NotaSegura actualmente guarda todas las notas en texto plano en un reducer de React en memoria. El requerimiento es agregar un módulo de encriptación/desencriptación usando el algoritmo RSA directamente, sin encriptación híbrida. Las notas quedan limitadas a ~190 caracteres por campo (título y contenido) dado el máximo que RSA-OAEP puede cifrar con clave de 2048 bits.

**Algoritmo:** RSA-OAEP, 2048-bit, SHA-256, vía WebCrypto API (`globalThis.crypto.subtle`). Disponible nativamente en Hermes (iOS/Android) y navegadores (Web). No se requieren paquetes npm adicionales.

---

## Límite de datos

| Clave | Padding | Máximo por campo |
|---|---|---|
| 2048-bit | RSA-OAEP + SHA-256 | **190 bytes (~190 chars ASCII)** |

Si el texto supera el límite, `encryptString` devuelve `{ ok: false, error: 'Text exceeds RSA limit (190 bytes)' }` y la nota no se guarda.

---

## Archivos a Crear

### `src/crypto/types.ts`

```ts
export type AppKeyPair = { publicKey: CryptoKey; privateKey: CryptoKey };

// Un campo cifrado es simplemente el ciphertext RSA en Base64
export type EncryptedPayload = { ciphertext: string };

export type EncryptedNote = {
  id: string;
  encryptedTitle: EncryptedPayload;
  encryptedContent: EncryptedPayload;
  createdAt: number;
  updatedAt: number;
};

export type Note = { id: string; title: string; content: string; createdAt: number; updatedAt: number };

export type CryptoResult<T> = { ok: true; value: T } | { ok: false; error: string };
```

### `src/crypto/rsa.ts`

Contiene todas las funciones del módulo:

- **`generateKeyPair()`** — genera par de claves RSA-OAEP 2048-bit
- **`encryptString(plaintext, publicKey)`** → `Promise<CryptoResult<EncryptedPayload>>`
- **`decryptString(payload, privateKey)`** → `Promise<CryptoResult<string>>`
- **`encryptNoteFields(title, content, publicKey)`** → cifra título y contenido
- **`decryptNoteFields(encryptedTitle, encryptedContent, privateKey)`** → descifra ambos campos

### `src/crypto/index.ts`

Export barrel de tipos y funciones públicas.

---

## Archivos a Modificar

### `src/store/notes-store.tsx`

- Reducer cifrado (síncrono): almacena `EncryptedNote[]`
- Descifrado async: `useEffect` + `useState<Note[]>`
- `createNote`/`updateNote` se vuelven async
- Se agrega `isReady: boolean` al contexto

### `src/app/note/[id].tsx`

- `handleSave` se vuelve `async`

---

## Orden de Implementación

1. `src/crypto/types.ts`
2. `src/crypto/rsa.ts`
3. `src/crypto/index.ts`
4. `src/store/notes-store.tsx`
5. `src/app/note/[id].tsx`

---

## Verificación

1. `npx tsc --noEmit` sin errores
2. Round-trip en consola: cifrar y descifrar un string conocido con `console.assert`
3. Estado cifrado: confirmar que `encryptedTitle.ciphertext` es Base64, no texto plano
4. Flujo UI: crear, editar y borrar notas cortas (< 190 chars)
5. Límite: notas > 190 chars no se guardan
6. Cross-platform: web, Android, iOS
