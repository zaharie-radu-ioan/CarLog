import { useState } from "react";
import { DOC_KINDS, DOC_KIND_LABELS, FILE_TYPES, LIMITS } from "../constants.js";
import { checkFutureDate, maxDateISO, todayISO } from "../utils/dates.js";
import formStyles from "./Form.module.css";
import styles from "./DocumentUpload.module.css";

// Upload one paper of a car: choose (or drop) a file, its kind, a title and, optionally, until when it is valid.
// onUpload(fields, addReminder) is given by the car page, which talks to the server.
export default function DocumentUpload({ onUpload }) {
  const [file, setFile] = useState(null);
  const [kind, setKind] = useState("insurance");
  const [title, setTitle] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [addReminder, setAddReminder] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  // A new key empties the file input after a successful upload (a file input cannot be controlled)
  const [inputKey, setInputKey] = useState(0);

  // Only RCA, ITP and road tax papers can become a deadline
  const reminderType = DOC_KINDS.find((k) => k.value === kind)?.reminder;

  function pickFile(f) {
    setFile(f ?? null);
    setError("");
    // The title is filled in for you, if it is still empty
    if (f && title.trim() === "") setTitle(DOC_KIND_LABELS[kind].replace(/ \(.*\)$/, ""));
  }

  function handleDrop(e) {
    e.preventDefault();
    setDragging(false);
    pickFile(e.dataTransfer.files[0]);
  }

  function validate() {
    if (!file) return "Choose a file (PDF, JPG, PNG or WEBP).";
    if (!FILE_TYPES.includes(file.type)) return "Only PDF, JPG, PNG or WEBP files are accepted.";
    if (file.size > LIMITS.fileMaxMb * 1024 * 1024) return `The file is larger than ${LIMITS.fileMaxMb} MB.`;
    if (title.trim() === "") return "The title is required.";
    if (title.trim().length > LIMITS.titleMax) return `The title has at most ${LIMITS.titleMax} characters.`;
    if (validUntil !== "") return checkFutureDate(validUntil);
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const message = validate();
    if (message) {
      setError(message);
      return;
    }
    setError("");
    setSending(true);
    try {
      await onUpload(
        { file, kind, title: title.trim(), validUntil },
        reminderType && validUntil !== "" && addReminder ? reminderType : null,
      );
      setFile(null);
      setTitle("");
      setValidUntil("");
      setInputKey((k) => k + 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <form className={`${formStyles.form} ${formStyles.flat}`} onSubmit={handleSubmit} noValidate data-testid="doc-form">
      {/* The whole box is the label of the file input: a click opens the file picker */}
      <label
        className={`${styles.drop} ${dragging ? styles.dragging : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
      >
        <input
          key={inputKey}
          className={styles.input}
          type="file"
          accept={FILE_TYPES.join(",")}
          onChange={(e) => pickFile(e.target.files[0])}
          data-testid="doc-file"
        />
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
          strokeLinejoin="round" aria-hidden="true" className={styles.icon}>
          <path d="M12 16V4M7 9l5-5 5 5" />
          <path d="M20 16v3a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-3" />
        </svg>
        {file ? (
          <span className={styles.fileName}>
            {file.name} · {(file.size / 1024).toFixed(0)} KB
          </span>
        ) : (
          <span>
            <strong>Choose a file</strong> or drop it here
          </span>
        )}
        <span className={formStyles.hint}>PDF, JPG, PNG or WEBP, up to {LIMITS.fileMaxMb} MB</span>
      </label>

      {/* One field under the other: the upload box is narrow */}
      <label className={formStyles.label} htmlFor="doc-kind">Kind</label>
      <select
        className={formStyles.field}
        id="doc-kind"
        value={kind}
        onChange={(e) => setKind(e.target.value)}
        data-testid="doc-kind"
      >
        {DOC_KINDS.map((k) => (
          <option key={k.value} value={k.value}>{k.label}</option>
        ))}
      </select>

      <label className={formStyles.label} htmlFor="doc-title">Title</label>
      <input
        className={formStyles.field}
        id="doc-title"
        type="text"
        maxLength={LIMITS.titleMax}
        placeholder="Ex: RCA policy 2027"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        data-testid="doc-title"
      />

      <label className={formStyles.label} htmlFor="doc-valid">Valid until (optional)</label>
      <input
        className={formStyles.field}
        id="doc-valid"
        type="date"
        min={todayISO()}
        max={maxDateISO()}
        value={validUntil}
        onChange={(e) => setValidUntil(e.target.value)}
        data-testid="doc-valid"
      />

      {reminderType && validUntil !== "" && (
        <label className={formStyles.checkbox}>
          <input type="checkbox" checked={addReminder} onChange={(e) => setAddReminder(e.target.checked)} />
          Also add a deadline on this date
        </label>
      )}

      {error && (
        <p className={formStyles.error} role="alert" data-testid="doc-error">
          {error}
        </p>
      )}

      <button className={formStyles.button} type="submit" disabled={sending} data-testid="doc-submit">
        {sending ? "Uploading..." : "Upload document"}
      </button>
    </form>
  );
}