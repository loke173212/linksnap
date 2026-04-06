import { useState, useEffect } from "react";
import UrlCard from "./UrlCard";
import "./UrlList.css";

interface Url {
  id: number;
  originalUrl: string;
  shortCode: string;
  clicks: number;
  expiresAt?: string | null;
  hasPassword?: boolean;
  isPrivate?: boolean;
  maxClicks?: number | null;
  tags?: string[];
}

interface UrlListProps { refresh: boolean; }

function UrlList({ refresh }: UrlListProps) {
  const [urls, setUrls] = useState<Url[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeTag, setActiveTag] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${import.meta.env.VITE_API_URL}/urls`)
      .then((res) => res.json())
      .then((data) => { setUrls(data); setIsLoading(false); });
  }, [refresh]);

  async function handleDelete(id: number) {
    await fetch(`${import.meta.env.VITE_API_URL}/urls/${id}`, { method: "DELETE" });
    setUrls(urls.filter((u) => u.id !== id));
  }

  function handleEdit(id: number, newUrl: string) {
    setUrls(urls.map((u) => u.id === id ? { ...u, originalUrl: newUrl } : u));
  }

  const allTags = Array.from(new Set(urls.flatMap((u) => u.tags || [])));

  const filtered = urls.filter((u) => {
    const matchesSearch = !search ||
      u.originalUrl.toLowerCase().includes(search.toLowerCase()) ||
      u.shortCode.toLowerCase().includes(search.toLowerCase());
    const matchesTag = !activeTag || (u.tags || []).includes(activeTag);
    return matchesSearch && matchesTag;
  });

  if (isLoading) return <p className="list-status">Loading...</p>;
  if (urls.length === 0) return <p className="list-status">No URLs yet — snap your first one above.</p>;

  return (
    <div className="list">
      <div className="list-controls">
        <input
          className="list-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search links..."
        />
        {allTags.length > 0 && (
          <div className="list-tags">
            <button
              className={`list-tag-btn ${!activeTag ? "list-tag-btn-active" : ""}`}
              onClick={() => setActiveTag(null)}
            >all</button>
            {allTags.map((tag) => (
              <button
                key={tag}
                className={`list-tag-btn ${activeTag === tag ? "list-tag-btn-active" : ""}`}
                onClick={() => setActiveTag(activeTag === tag ? null : tag)}
              >{tag}</button>
            ))}
          </div>
        )}
      </div>

      <p className="list-label">{filtered.length} of {urls.length} link{urls.length !== 1 ? "s" : ""}</p>

      {filtered.length === 0
        ? <p className="list-status">No links match your search.</p>
        : (
          <div className="list-grid">
            {filtered.map((url) => (
              <UrlCard key={url.id} {...url} onDelete={handleDelete} onEdit={handleEdit} />
            ))}
          </div>
        )
      }
    </div>
  );
}

export default UrlList;
