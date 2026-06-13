# Plan de Pruebas — Módulo de Encriptación RSA

**Proyecto:** NotaSegura  
**Módulo:** `src/crypto/` + integración en `src/store/notes-store.tsx`  
**Fecha:** 2026-06-05  
**Algoritmo:** RSA-OAEP, 2048-bit, SHA-256, vía WebCrypto API  

---

## Requisitos previos

Antes de ejecutar cualquier prueba, levantar la aplicación:

```bash
npm run web        # Recomendado para pruebas de consola (DevTools del navegador)
# o
npm run android    # Requiere emulador Android corriendo
# o
npm run ios        # Requiere simulador iOS (solo macOS)
```

Para las pruebas que requieren ver la consola:
- **Web:** Abrir DevTools del navegador → pestaña **Console** (F12 en Chrome/Edge)
- **Android:** Ejecutar `npx react-native log-android` en otra terminal
- **iOS:** Ejecutar `npx react-native log-ios` en otra terminal

---

## Prueba 1 — Generación del par de claves RSA

**Objetivo:** Verificar que `generateKeyPair()` genera correctamente un par de claves RSA-OAEP.

**Cómo agregar el log de verificación:**

Abrir `src/store/notes-store.tsx`, buscar el `useEffect` que llama a `generateKeyPair()` (línea 74) y modificarlo temporalmente:

```ts
useEffect(() => {
  generateKeyPair().then(kp => {
    keyPairRef.current = kp;
    setIsReady(true);

    // PRUEBA 1 — Verificación del par de claves (eliminar después)
    console.log('=== PRUEBA 1: Par de claves RSA generado ===');
    console.log('Tipo clave pública:', kp.publicKey.type);           // Esperado: "public"
    console.log('Algoritmo clave pública:', kp.publicKey.algorithm); // Esperado: { name: "RSA-OAEP", ... }
    console.log('Tipo clave privada:', kp.privateKey.type);          // Esperado: "private"
    console.log('Extractable privada:', kp.privateKey.extractable);  // Esperado: false
    console.log('Usos clave pública:', kp.publicKey.usages);         // Esperado: ["encrypt"]
    console.log('Usos clave privada:', kp.privateKey.usages);        // Esperado: ["decrypt"]
  });
}, []);
```

**Resultado esperado en consola:**
```
=== PRUEBA 1: Par de claves RSA generado ===
Tipo clave pública: public
Algoritmo clave pública: { name: "RSA-OAEP", modulusLength: 2048, publicExponent: ..., hash: { name: "SHA-256" } }
Tipo clave privada: private
Extractable privada: false
Usos clave pública: ["encrypt"]
Usos clave privada: ["decrypt"]
```

**Criterio de éxito:** Todos los valores coinciden con lo esperado. En particular, `extractable: false` garantiza que la clave privada nunca puede salir del contexto seguro de WebCrypto.

---

## Prueba 2 — Round-trip de cifrado/descifrado (función unitaria)

**Objetivo:** Verificar que un texto cifrado con la clave pública se puede descifrar correctamente con la clave privada y se obtiene el texto original.

**Cómo agregar el log de verificación:**

En el mismo `useEffect` de `generateKeyPair()`, agregar después del código de la Prueba 1:

```ts
// PRUEBA 2 — Round-trip cifrado/descifrado (eliminar después)
console.log('=== PRUEBA 2: Round-trip cifrado/descifrado ===');
const { encryptString, decryptString } = await import('@/crypto');

const textoOriginal = 'Nota secreta de prueba 123';
const cifrado = await encryptString(textoOriginal, kp.publicKey);

console.log('Cifrado ok:', cifrado.ok);  // Esperado: true

if (cifrado.ok) {
  console.log('Ciphertext (Base64):', cifrado.value.ciphertext);
  // Esperado: string largo en Base64, NO el texto original

  const descifrado = await decryptString(cifrado.value, kp.privateKey);
  console.log('Descifrado ok:', descifrado.ok);      // Esperado: true
  console.log('Texto recuperado:', descifrado.value); // Esperado: "Nota secreta de prueba 123"

  const coincide = descifrado.ok && descifrado.value === textoOriginal;
  console.assert(coincide, 'ERROR: El texto descifrado no coincide con el original');
  console.log('Round-trip exitoso:', coincide);       // Esperado: true
}
```

**Resultado esperado en consola:**
```
=== PRUEBA 2: Round-trip cifrado/descifrado ===
Cifrado ok: true
Ciphertext (Base64): AAEC... (string de ~344 caracteres en Base64, no legible)
Descifrado ok: true
Texto recuperado: Nota secreta de prueba 123
Round-trip exitoso: true
```

**Lo que confirma esta prueba:**
- El ciphertext NO es el texto original (está cifrado)
- El texto descifrado ES exactamente igual al original
- La clave pública cifra y la privada descifra correctamente

---

## Prueba 3 — El estado interno guarda datos cifrados (no texto plano)

**Objetivo:** Confirmar que el reducer del store guarda `EncryptedNote[]` con Base64, no con el texto original.

**Cómo agregar el log de verificación:**

Abrir `src/store/notes-store.tsx`, buscar la función `encryptedReducer` (línea 36) y agregar un log en el caso `'CREATE'`:

```ts
case 'CREATE': {
  const { id, encryptedTitle, encryptedContent, now } = action.payload;

  // PRUEBA 3 — Verificar que el reducer recibe datos cifrados (eliminar después)
  console.log('=== PRUEBA 3: Datos en el reducer (deben ser Base64) ===');
  console.log('encryptedTitle.ciphertext:', action.payload.encryptedTitle.ciphertext);
  // Esperado: string Base64 largo, NO el título de la nota
  console.log('encryptedContent.ciphertext:', action.payload.encryptedContent.ciphertext);
  // Esperado: string Base64 largo, NO el contenido de la nota

  return [{ id, encryptedTitle, encryptedContent, createdAt: now, updatedAt: now }, ...state];
}
```

**Cómo ejecutar:**  
Con la app corriendo, crear una nota nueva con título "Mi nota" y contenido "Texto de prueba".

**Resultado esperado en consola:**
```
=== PRUEBA 3: Datos en el reducer (deben ser Base64) ===
encryptedTitle.ciphertext: AAEC... (string largo en Base64 — NO "Mi nota")
encryptedContent.ciphertext: BBFE... (string largo en Base64 — NO "Texto de prueba")
```

**Criterio de éxito:** Los valores de `ciphertext` son strings Base64 irreconocibles, no el texto original.

---

## Prueba 4 — Flujo completo: Crear nota desde la UI

**Objetivo:** Verificar el flujo completo de creación de nota desde la interfaz hasta la pantalla de lista.

**Pasos (sin modificar código):**

1. Abrir la app en el navegador (`npm run web`)
2. Verificar que la pantalla principal muestra "No notes yet"
3. Presionar el botón **"+"** (FAB) en la esquina inferior derecha
4. En la pantalla del editor:
   - Escribir en el campo **Title**: `Prueba RSA` (9 bytes — dentro del límite)
   - Escribir en el campo **Write your note…**: `Contenido cifrado` (16 bytes — dentro del límite)
5. Presionar el botón de guardar (ícono de check ✓ en la cabecera)
6. La app debe navegar de regreso a la lista de notas

**Resultado esperado:**
- La lista muestra la nota con título **"Prueba RSA"** y vista previa **"Contenido cifrado"**
- El texto se muestra correctamente (indica que el descifrado funcionó)
- No aparecen mensajes de error en pantalla

---

## Prueba 5 — Flujo completo: Editar nota existente

**Objetivo:** Verificar que editar una nota funciona correctamente (re-cifrado y re-descifrado).

**Pasos:**

1. Desde la lista de notas, presionar sobre la nota "Prueba RSA" creada en la Prueba 4
2. La pantalla del editor debe mostrar:
   - Title: `Prueba RSA` (descifrado correcto del título)
   - Contenido: `Contenido cifrado` (descifrado correcto del contenido)
3. Cambiar el título a: `Nota editada`
4. Cambiar el contenido a: `Nuevo contenido`
5. Presionar el ícono de check ✓ para guardar

**Resultado esperado:**
- La lista de notas muestra el título actualizado **"Nota editada"** y el contenido **"Nuevo contenido"**
- La nota aparece en primer lugar (se ordenan por `updatedAt` descendente)

---

## Prueba 6 — Flujo completo: Eliminar nota

**Objetivo:** Verificar que borrar una nota la elimina del estado cifrado y de la vista.

**Pasos:**

1. Desde la lista de notas, presionar sobre "Nota editada"
2. En la pantalla del editor, presionar el ícono de basura 🗑 (esquina superior derecha)
3. La app debe navegar de regreso a la lista

**Resultado esperado:**
- La lista muestra "No notes yet" (la nota fue eliminada)
- No quedan rastros de la nota en pantalla

---

## Prueba 7 — Límite de 190 bytes: Texto que excede el límite RSA

**Objetivo:** Verificar que el módulo rechaza texto que supera los 190 bytes permitidos por RSA-OAEP.

**Cómo agregar el log de verificación:**

En el `useEffect` de `generateKeyPair()`, agregar:

```ts
// PRUEBA 7 — Límite RSA (eliminar después)
console.log('=== PRUEBA 7: Límite de 190 bytes ===');
const { encryptString } = await import('@/crypto');

// Texto exactamente en el límite: 190 caracteres ASCII (190 bytes)
const textoLimite = 'A'.repeat(190);
const resultadoLimite = await encryptString(textoLimite, kp.publicKey);
console.log('190 bytes — ok:', resultadoLimite.ok); // Esperado: true

// Texto que supera el límite: 191 caracteres ASCII (191 bytes)
const textoExcede = 'A'.repeat(191);
const resultadoExcede = await encryptString(textoExcede, kp.publicKey);
console.log('191 bytes — ok:', resultadoExcede.ok);           // Esperado: false
console.log('191 bytes — error:', !resultadoExcede.ok && resultadoExcede.error);
// Esperado: "Text exceeds RSA limit (190 bytes). Got 191 bytes."

// Texto con caracteres multibyte (emoji = 4 bytes cada uno)
// 48 emojis × 4 bytes = 192 bytes → debe fallar
const textoEmoji = '🔒'.repeat(48);
const resultadoEmoji = await encryptString(textoEmoji, kp.publicKey);
console.log('48 emojis (192 bytes) — ok:', resultadoEmoji.ok); // Esperado: false
```

**Resultado esperado en consola:**
```
=== PRUEBA 7: Límite de 190 bytes ===
190 bytes — ok: true
191 bytes — ok: false
191 bytes — error: Text exceeds RSA limit (190 bytes). Got 191 bytes.
48 emojis (192 bytes) — ok: false
```

**Nota importante:** El límite aplica a *bytes*, no a *caracteres*. Un emoji ocupa 4 bytes, por lo que el límite real en emojis es 47 (188 bytes). Un texto en español con tildes puede ocupar 2 bytes por carácter en algunos casos (UTF-8).

---

## Prueba 8 — Intento de descifrado con clave incorrecta

**Objetivo:** Verificar que descifrar con una clave privada diferente falla de forma controlada (sin crash).

**Cómo agregar el log de verificación:**

```ts
// PRUEBA 8 — Clave incorrecta (eliminar después)
console.log('=== PRUEBA 8: Descifrado con clave incorrecta ===');
const { encryptString, decryptString, generateKeyPair: genKP } = await import('@/crypto');

// Generar un segundo par de claves
const otroPar = await genKP();

// Cifrar con la clave pública correcta
const cifrado = await encryptString('dato secreto', kp.publicKey);

if (cifrado.ok) {
  // Intentar descifrar con la clave privada INCORRECTA
  const descifradoMal = await decryptString(cifrado.value, otroPar.privateKey);
  console.log('Descifrado con clave incorrecta — ok:', descifradoMal.ok);    // Esperado: false
  console.log('Error controlado:', !descifradoMal.ok && descifradoMal.error); // Esperado: mensaje de error

  // Verificar que la app NO crasheó (esto se ejecuta si todo está bien)
  console.log('App sigue funcionando después del error: true');
}
```

**Resultado esperado en consola:**
```
=== PRUEBA 8: Descifrado con clave incorrecta ===
Descifrado con clave incorrecta — ok: false
Error controlado: The operation failed for an operation-specific reason (o similar DOMException)
App sigue funcionando después del error: true
```

**Criterio de éxito:** El error se captura con `CryptoResult { ok: false }` y la app no se cuelga ni lanza una excepción no manejada.

---

## Prueba 9 — Verificación TypeScript (sin ejecutar la app)

**Objetivo:** Confirmar que no hay errores de tipos en todo el proyecto.

**Comando:**
```bash
npx tsc --noEmit
```

**Resultado esperado:**
```
(sin salida) — exit code 0
```

Si hay errores, se muestran con el archivo y número de línea.

---

## Prueba 10 — Cross-platform

**Objetivo:** Confirmar que el módulo RSA funciona en los tres entornos soportados.

| Plataforma | Comando | Motor JS | WebCrypto disponible |
|---|---|---|---|
| Web | `npm run web` | V8 (navegador) | Sí (nativo) |
| Android | `npm run android` | Hermes | Sí (desde RN 0.71+) |
| iOS | `npm run ios` | Hermes | Sí (desde RN 0.71+) |

**Pasos para cada plataforma:**
1. Levantar la app con el comando correspondiente
2. Ejecutar la Prueba 4 (crear nota) en esa plataforma
3. Verificar que la nota aparece en la lista correctamente
4. Verificar en la consola que no hay errores de `crypto is not defined` ni similares

**Resultado esperado:** La prueba 4 funciona en los tres entornos sin errores.

---

## Resumen de pruebas

| # | Prueba | Método | Cubre |
|---|---|---|---|
| 1 | Generación de par de claves | Console log | `generateKeyPair()` |
| 2 | Round-trip cifrado/descifrado | Console + assert | `encryptString()` + `decryptString()` |
| 3 | Estado interno cifrado | Console log en reducer | Integración store |
| 4 | Crear nota desde UI | Manual UI | Flujo completo create |
| 5 | Editar nota existente | Manual UI | Flujo completo update |
| 6 | Eliminar nota | Manual UI | Flujo completo delete |
| 7 | Límite de 190 bytes | Console log | Validación de tamaño |
| 8 | Clave incorrecta | Console log | Manejo de errores |
| 9 | Verificación TypeScript | `npx tsc --noEmit` | Tipos correctos |
| 10 | Cross-platform | Manual UI x3 | Web + Android + iOS |

---

## Limpieza después de las pruebas

Todos los bloques marcados con `// PRUEBA X — ... (eliminar después)` deben removerse del código antes de entregar. Solo las pruebas 4, 5, 6, 9 y 10 no requieren modificar el código.
