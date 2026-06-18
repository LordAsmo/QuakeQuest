import { useEffect, useMemo, useState } from "react";
import { NOTE_MAX_CHARS } from "../game/constants";
import { addNote, loadNotes, saveNotes, type Note } from "../storage/notes";

export default function NotesPanel() {
  const [text, setText] = useState("");
  const [notes, setNotes] = useState<Note[]>([]);

  useEffect(() => {
    setNotes(loadNotes().sort((a, b) => b.createdAt - a.createdAt));
  }, []);

  const remaining = NOTE_MAX_CHARS - text.length;

  const canSubmit = useMemo(() => {
    const t = text.trim();
    return t.length > 0 && t.length <= NOTE_MAX_CHARS;
  }, [text]);

  function submit() {
    if (!canSubmit) return;
    const n = addNote(text);
    const next = [n, ...notes];
    setNotes(next);
    saveNotes(next);
    setText("");
  }

  return (
    <section>
      <h2>Optional reflection note</h2>
      <p className="small">What did you learn? What would you do differently next time?</p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={NOTE_MAX_CHARS}
        rows={3}
        style={{ width: "100%" }}
        placeholder="Write a short note..."
      />
      <div className="small" style={{ display: "flex", justifyContent: "space-between" }}>
        <span>{remaining} characters left</span>
        <button onClick={submit} disabled={!canSubmit}>Submit</button>
      </div>

      <h3 style={{ marginTop: 16 }}>Notes</h3>
      {notes.length === 0 ? (
        <p className="small">No notes yet.</p>
      ) : (
        <ul>
          {notes.map((n) => (
            <li key={n.id}>
              <div>{n.text}</div>
              <div className="small">{new Date(n.createdAt).toLocaleString()}</div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
