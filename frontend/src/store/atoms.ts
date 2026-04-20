import { atom } from 'jotai';
import { Message, PatientContext } from '../types';

// Session
export const sessionIdAtom = atom<string | null>(null);

// Patient context (structured input)
export const patientContextAtom = atom<PatientContext>({
  patientName: '',
  disease: '',
  location: '',
});

// All messages in the current session
export const messagesAtom = atom<Message[]>([]);

// Whether the assistant is currently loading
export const isLoadingAtom = atom<boolean>(false);

// Current input text in the chat box
export const inputAtom = atom<string>('');

// Active tab in the sidebar ('publications' | 'trials')
export const activeTabAtom = atom<'publications' | 'trials'>('publications');

// Index of the message whose results are shown in the sidebar
export const selectedMessageIndexAtom = atom<number | null>(null);

// Derived: selected message
export const selectedMessageAtom = atom((get) => {
  const messages = get(messagesAtom);
  const idx = get(selectedMessageIndexAtom);
  if (idx === null) {
    // Default to last assistant message
    const last = [...messages].reverse().find(m => m.role === 'assistant');
    return last ?? null;
  }
  return messages[idx] ?? null;
});

// Whether the context panel (left sidebar) is open
export const contextPanelOpenAtom = atom<boolean>(true);

// Error state
export const errorAtom = atom<string | null>(null);
