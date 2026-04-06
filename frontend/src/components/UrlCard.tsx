import { useState } from "react";
import "./UrlCard.css";

interface UrlCardProps {
  id: number;
  originalUrl: string;
  shortCode: string;
  clicks: number;
  expiresAt?: string | null;
  hasPassword?: boolean;
  isPrivate?: boolean;
  maxClicks?: number | null;
  tags?: string[];
  onDelete: (id: number) => void;
  onEdit: (id: number, newUrl: string) => void;
}

function UrlCard({ id, originalUrl, shortCode, clicks, expiresAt, hasPassword, isPrivate, maxClicks, tags, onDelete, onEdit }: UrlCardProps) {
  const shortUrl = `${import.meta.env.VITE_API_URL}/${shortCode}`;
  const [editing, setEditing] = useState(false);
  const [editValue, setEditValue] = useState(originalUrl);
  const [editError, setEditError] = useState<string | null>(null);

  function copyToClipboard() {
    navigator.clipboard.writeText(shortUrl);
  }

  async function handleSaveEdit() {
    if (!editValue || editValue === originalUrl) { setEditing(false); return; }
    const res = await fetch(`${import.meta.env.VITE_API_URL}/urls/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ originalUrl: editValue }),
    });
    if (!res.ok) {
      const data = await res.json();
      setEditError(data.error || "Failed to update.");
      return;
    }
    onEdit(id, editValue);
    setEditing(false);
    setEditError(null);
  }

  const isExpired = expiresAt ? new Date() > new Date(expiresAt) : false;
  const isMaxed = maxClicks !== null && maxClicks !== undefined && clicks >= maxClicks;

  return (
    <div className={`card ${isExpired || isMaxed ? "card-disabled" : ""}`}>
      <div className="card-main">
        {editing ? (
          <div className="card-edit-row">
            <input
              className="card-edit-input"
              value={editValue}
              onChange={(e) => { setEditValue(e.target.value); setEditError(null); }}
              onKeyDown={(e) => { if (e.key === "Enter") handleSaveEdit(); if (e.key === "Escape") setEditing(false); }}
              autoFocus
            />
            <button className="card-btn" onClick={handleSaveEdit}>Save</button>
            <button className="card-btn" onClick={() => { setEditing(false); setEditError(null); }}>Cancel</button>
          </div>
        ) : (
          <p className="card-original">{originalUrl}</p>
        )}
        {editError && <p className="card-edit-error">{editError}</p>}
        <a className="card-short" href={shortUrl} target="_blank" rel="noreferrer">{shortUrl}</a>

        {tags && tags.length > 0 && (
          <div className="card-tags">
            {tags.map((tag) => <span key={tag} className="card-tag">{tag}</span>)}
          </div>
        )}
      </div>

      <div className="card-meta">
        <div className="card-info">
          <span className="card-clicks">{clicks}{maxClicks ? `/${maxClicks}` : ""} clicks</span>
          <div className="card-badges">
            {hasPassword && <span className="badge badge-lock">🔒 password</span>}
            {isPrivate && <span className="badge badge-private">private</span>}
            {isExpired && <span className="badge badge-expired">expired</span>}
            {isMaxed && <span className="badge badge-expired">maxed</span>}
            {expiresAt && !isExpired && (
              <span className="badge badge-expiry">expires {new Date(expiresAt).toLocaleDateString()}</span>
            )}
          </div>
        </div>
        <div className="card-actions">
          <button className="card-btn" onClick={copyToClipboard}>Copy</button>
          {!editing && <button className="card-btn" onClick={() => setEditing(true)}>Edit</button>}
          <button className="card-btn card-btn-delete" onClick={() => onDelete(id)}>Delete</button>
        </div>
      </div>
    </div>
  );
}

export default UrlCard;
