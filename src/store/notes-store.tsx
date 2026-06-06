import { createContext, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';

import {
  decryptNoteFields,
  encryptNoteFields,
  generateKeyPair,
  type AppKeyPair,
  type EncryptedNote,
  type EncryptedPayload,
  type Note,
} from '@/crypto';

export type { Note };

type EncryptedAction =
  | {
      type: 'CREATE';
      payload: {
        id: string;
        encryptedTitle: EncryptedPayload;
        encryptedContent: EncryptedPayload;
        now: number;
      };
    }
  | {
      type: 'UPDATE';
      payload: {
        id: string;
        encryptedTitle: EncryptedPayload;
        encryptedContent: EncryptedPayload;
        now: number;
      };
    }
  | { type: 'DELETE'; payload: { id: string } };

function encryptedReducer(state: EncryptedNote[], action: EncryptedAction): EncryptedNote[] {
  switch (action.type) {
    case 'CREATE': {
      const { id, encryptedTitle, encryptedContent, now } = action.payload;
      return [{ id, encryptedTitle, encryptedContent, createdAt: now, updatedAt: now }, ...state];
    }
    case 'UPDATE':
      return state.map(n =>
        n.id === action.payload.id
          ? {
              ...n,
              encryptedTitle: action.payload.encryptedTitle,
              encryptedContent: action.payload.encryptedContent,
              updatedAt: action.payload.now,
            }
          : n
      );
    case 'DELETE':
      return state.filter(n => n.id !== action.payload.id);
  }
}

type NotesContextValue = {
  notes: Note[];
  isReady: boolean;
  encryptionError: string | null;
  createNote: (title: string, content: string) => Promise<void>;
  updateNote: (id: string, title: string, content: string) => Promise<void>;
  deleteNote: (id: string) => void;
};

const NotesContext = createContext<NotesContextValue | null>(null);

export function NotesProvider({ children }: { children: ReactNode }) {
  const keyPairRef = useRef<AppKeyPair | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [encryptionError, setEncryptionError] = useState<string | null>(null);

  useEffect(() => {
    generateKeyPair().then(kp => {
      keyPairRef.current = kp;
      setIsReady(true);
    });
  }, []);

  const [encryptedNotes, dispatch] = useReducer(encryptedReducer, []);
  const [notes, setNotes] = useState<Note[]>([]);

  useEffect(() => {
    const kp = keyPairRef.current;
    if (!kp) return;
    let cancelled = false;

    Promise.all(
      encryptedNotes.map(async en => {
        const result = await decryptNoteFields(en.encryptedTitle, en.encryptedContent, kp.privateKey);
        if (!result.ok) return null;
        return {
          id: en.id,
          title: result.value.title,
          content: result.value.content,
          createdAt: en.createdAt,
          updatedAt: en.updatedAt,
        } satisfies Note;
      })
    ).then(decrypted => {
      if (cancelled) return;
      const valid = (decrypted.filter((n): n is Note => n !== null))
        .sort((a, b) => b.updatedAt - a.updatedAt);
      setNotes(valid);
    });

    return () => {
      cancelled = true;
    };
  }, [encryptedNotes, isReady]);

  const createNote = async (title: string, content: string): Promise<void> => {
    const kp = keyPairRef.current;
    if (!kp) return;
    const result = await encryptNoteFields(title, content, kp.publicKey);
    if (!result.ok) {
      setEncryptionError(result.error);
      return;
    }
    setEncryptionError(null);
    const now = Date.now();
    dispatch({
      type: 'CREATE',
      payload: {
        id: crypto.randomUUID(),
        encryptedTitle: result.value.encryptedTitle,
        encryptedContent: result.value.encryptedContent,
        now,
      },
    });
  };

  const updateNote = async (id: string, title: string, content: string): Promise<void> => {
    const kp = keyPairRef.current;
    if (!kp) return;
    const result = await encryptNoteFields(title, content, kp.publicKey);
    if (!result.ok) {
      setEncryptionError(result.error);
      return;
    }
    setEncryptionError(null);
    dispatch({
      type: 'UPDATE',
      payload: {
        id,
        encryptedTitle: result.value.encryptedTitle,
        encryptedContent: result.value.encryptedContent,
        now: Date.now(),
      },
    });
  };

  const deleteNote = (id: string) => dispatch({ type: 'DELETE', payload: { id } });

  return (
    <NotesContext.Provider value={{ notes, isReady, encryptionError, createNote, updateNote, deleteNote }}>
      {children}
    </NotesContext.Provider>
  );
}

export function useNotes() {
  const ctx = useContext(NotesContext);
  if (!ctx) throw new Error('useNotes must be used within NotesProvider');
  return ctx;
}
