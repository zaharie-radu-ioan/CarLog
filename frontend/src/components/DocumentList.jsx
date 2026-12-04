import { DOC_KIND_LABELS } from "../constants.js";
import { daysLeft, formatDate, relativeDays } from "../utils/dates.js";
import styles from "./DocumentList.module.css";

function formatSize(bytes) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// The papers of one car. onOpen and onDelete are given by the car page.
export default function DocumentList({ documents, onOpen, onDelete }) {
  if (documents.length === 0) {
    return (
      <p className="empty" data-testid="docs-empty">
        No documents yet. Upload the talon, the RCA policy or a service invoice.
      </p>
    );
  }

  return (
    <ul className={styles.list}>
      {documents.map((doc) => {
        const days = doc.validUntil ? daysLeft(doc.validUntil) : null;
        const state = days === null ? "" : days < 0 ? styles.expired : days <= 30 ? styles.soon : styles.valid;
        return (
          <li key={doc.id} className={styles.item} data-testid="doc">
            <span className={styles.icon} aria-hidden="true">
              {doc.mimeType === "application/pdf" ? "PDF" : "IMG"}
            </span>
            <div className={styles.info}>
              <p className={styles.title}>{doc.title}</p>
              <p className={styles.meta}>
                {DOC_KIND_LABELS[doc.kind]} · {doc.fileName} · {formatSize(doc.size)}
              </p>
              {days !== null && (
                <p className={`${styles.validity} ${state}`}>
                  {days < 0 ? "Expired" : "Valid until"}{" "}
                  <time dateTime={doc.validUntil}>{formatDate(doc.validUntil)}</time> ({relativeDays(days)})
                </p>
              )}
            </div>
            <div className={styles.actions}>
              <button type="button" className={styles.open} onClick={() => onOpen(doc)} data-testid="doc-open">
                Open
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => onDelete(doc)}
                aria-label={`Delete ${doc.title}`}
                data-testid="doc-delete"
              >
                Delete
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}