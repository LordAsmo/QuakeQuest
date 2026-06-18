import { NOTE_MAX_CHARS } from "../game/constants";

export type Note = { id: string; text: string; createdAt: number };

const KEY = "quakequest_notes";

export function loadNotes(): Note[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Note[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveNotes(notes: Note[]) {
  localStorage.setItem(KEY, JSON.stringify(notes));
}

export function addNote(text: string): Note {
  const trimmed = text.trim().slice(0, NOTE_MAX_CHARS);
  return { id: crypto.randomUUID(), text: trimmed, createdAt: Date.now() };
}
