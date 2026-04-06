import { useState } from "react";
import "./UrlForm.css";

interface UrlFormProps { onUrlCreated: () => void; }

function UrlForm({ onUrlCreated }: UrlFormProps) {
  const [inputValue, setInputValue] = useState("");
  const [customCode, setCustomCode] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [password, setPassword] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [maxClicks, setMaxClicks] = useState("");
  const [tags, setTags] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!inputValue) return;
    setIsLoading(true);
    setError(null);

    const body: Record<string, unknown> = { originalUrl: inputValue };
    if (customCode) body.customCode = customCode;
    if (expiresAt) body.expiresAt = expiresAt;
    if (password) body.password = password;
    if (isPrivate) body.isPrivate = true;
    if (maxClicks) body.maxClicks = parseInt(maxClicks);
    if (tags) body.tags = tags.split(",").map((t) => t.trim()).filter(Boolean);

    const res = await fetch(`${import.meta.env.VITE_API_URL}/urls`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error || "Something went wrong.");
      setIsLoading(false);
      return;
    }

    setInputValue("");
    setCustomCode("");
    setExpiresAt("");
    setPassword("");
    setIsPrivate(false);
    setMaxClicks("");
    setTags("");
    setShowAdvanced(false);
    setIsLoading(false);
    onUrlCreated();
  }

  return (
    <div className="form-container">
      <p className="form-label">Paste your long URL</p>
      <div className="form-row">
        <input
          className={`form-input ${error ? "form-input-error" : ""}`}
          value={inputValue}
          onChange={(e) => { setInputValue(e.target.value); setError(null); }}
          onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
          placeholder="https://example.com/very/long/url..."
        />
        <button className="form-button" onClick={handleSubmit} disabled={isLoading}>
          {isLoading ? "..." : "Snap →"}
        </button>
      </div>

      {error && <p className="form-error">{error}</p>}

      <button className="form-advanced-toggle" onClick={() => setShowAdvanced(!showAdvanced)}>
        {showAdvanced ? "▲ Hide options" : "▼ Advanced options"}
      </button>

      {showAdvanced && (
        <div className="form-advanced">
          <div className="form-advanced-grid">
            <div className="form-field">
              <label>Custom alias</label>
              <input
                className="form-input-sm"
                value={customCode}
                onChange={(e) => setCustomCode(e.target.value)}
                placeholder="my-link"
              />
            </div>
            <div className="form-field">
              <label>Expires at</label>
              <input
                className="form-input-sm"
                type="datetime-local"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label>Password</label>
              <input
                className="form-input-sm"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Optional"
              />
            </div>
            <div className="form-field">
              <label>Max clicks</label>
              <input
                className="form-input-sm"
                type="number"
                min="1"
                value={maxClicks}
                onChange={(e) => setMaxClicks(e.target.value)}
                placeholder="Unlimited"
              />
            </div>
          </div>
          <div className="form-field">
            <label>Tags (comma separated)</label>
            <input
              className="form-input-sm"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="work, project, social"
            />
          </div>
          <label className="form-checkbox-label">
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
            />
            Private link (hidden from the list)
          </label>
        </div>
      )}
    </div>
  );
}

export default UrlForm;
