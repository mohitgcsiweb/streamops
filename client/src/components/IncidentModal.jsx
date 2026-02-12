import { useState, useEffect } from "react";
import { COLORS, formatTime } from "../utils/constants";

export default function IncidentModal({ session, initialNote, onClose, onSubmit }) {
  const [note, setNote] = useState(initialNote || "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setNote(initialNote || "");
  }, [initialNote]);

  const handleSubmit = async () => {
    if (!note.trim() || submitting) return;
    setSubmitting(true);
    try {
      await onSubmit(session.id, note.trim());
      onClose();
    } catch (err) {
      console.error("Failed to flag incident:", err);
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        background: "rgba(0,0,0,0.7)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 200,
      }}
      onClick={onClose}
    >
      <div
        className="animate-fade"
        style={{
          background: COLORS.surface,
          border: `1px solid ${COLORS.border}`,
          borderRadius: 16,
          padding: 28,
          width: 440,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>Flag Incident</h3>
        <p style={{ fontSize: 12, color: COLORS.textMuted, marginBottom: 20 }}>
          {session.name} — {formatTime(new Date())}
        </p>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Describe what happened (e.g., 'Stream froze for 15 seconds during crowd segment, possible cellular congestion')..."
          style={{
            width: "100%",
            height: 100,
            padding: 14,
            borderRadius: 10,
            background: COLORS.bg,
            border: `1px solid ${COLORS.border}`,
            color: COLORS.text,
            fontFamily: "'DM Sans', sans-serif",
            fontSize: 13,
            resize: "vertical",
            outline: "none",
          }}
          onFocus={(e) => (e.target.style.borderColor = COLORS.cyan)}
          onBlur={(e) => (e.target.style.borderColor = COLORS.border)}
        />
        <div style={{ display: "flex", gap: 10, marginTop: 16, justifyContent: "flex-end" }}>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn-primary"
            onClick={handleSubmit}
            disabled={!note.trim() || submitting}
            style={{ opacity: !note.trim() || submitting ? 0.5 : 1 }}
          >
            {submitting ? "Flagging..." : "Flag Incident"}
          </button>
        </div>
      </div>
    </div>
  );
}
