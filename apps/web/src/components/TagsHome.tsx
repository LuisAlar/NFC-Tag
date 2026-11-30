import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AdminApiError,
  clearAdminToken,
  createAdminTag,
  deleteAdminTag,
  getSavedAdminToken,
  listAdminTags,
  saveAdminToken,
  type AdminTag,
  type TagKind,
} from '../lib/adminClient';
import './TagsHome.css';

export function TagsHome() {
  const [token, setToken] = useState<string | null>(() => getSavedAdminToken());
  const [tokenInput, setTokenInput] = useState('');
  const [tags, setTags] = useState<AdminTag[]>([]);
  const [loading, setLoading] = useState(Boolean(token));
  const [creating, setCreating] = useState(false);
  const [linkingId, setLinkingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [kind, setKind] = useState<TagKind>('gift');
  const [customId, setCustomId] = useState('');
  const [newestId, setNewestId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let ignore = false;

    listAdminTags(token)
      .then((list) => {
        if (ignore) return;
        setTags(list);
        setError(null);
        saveAdminToken(token);
      })
      .catch((err) => {
        if (ignore) return;
        if (err instanceof AdminApiError && err.status === 403) {
          clearAdminToken();
          setToken(null);
          setTags([]);
          setError('Incorrect password.');
        } else {
          setError(err instanceof Error ? err.message : 'Could not load tags.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [token]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = tokenInput.trim();
    if (!trimmed) return;
    setTokenInput('');
    setLoading(true);
    setError(null);
    setToken(trimmed);
  };

  const handleLock = () => {
    clearAdminToken();
    setToken(null);
    setTags([]);
    setNewestId(null);
    setError(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || creating) return;
    setCreating(true);
    setError(null);
    try {
      const created = await createAdminTag(token, { kind, customId });
      setCustomId('');
      setNewestId(created.tag_id);
      const updated = await listAdminTags(token);
      setTags(updated);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 403) {
        handleLock();
        setError('Password expired or invalid.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not create tag.');
      }
    } finally {
      setCreating(false);
    }
  };

  const handleLinkTag = async (tag: AdminTag) => {
    if (!token || !tag.item_id || linkingId) return;
    setLinkingId(tag.tag_id);
    setError(null);
    try {
      const created = await createAdminTag(token, { kind: 'gift', itemId: tag.item_id });
      setNewestId(created.tag_id);
      const updated = await listAdminTags(token);
      setTags(updated);
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 403) {
        handleLock();
        setError('Password expired or invalid.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not create linked tag.');
      }
    } finally {
      setLinkingId(null);
    }
  };

  const handleDelete = async (tag: AdminTag) => {
    if (!token || deletingId) return;
    if (confirmDeleteId !== tag.tag_id) {
      setConfirmDeleteId(tag.tag_id);
      return;
    }
    setDeletingId(tag.tag_id);
    setConfirmDeleteId(null);
    setError(null);
    try {
      await deleteAdminTag(token, tag.tag_id);
      setTags((prev) => prev.filter((t) => t.tag_id !== tag.tag_id));
      setNewestId((prev) => (prev === tag.tag_id ? null : prev));
    } catch (err) {
      if (err instanceof AdminApiError && err.status === 403) {
        handleLock();
        setError('Password expired or invalid.');
      } else {
        setError(err instanceof Error ? err.message : 'Could not delete tag.');
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleCopy = async (tag: AdminTag) => {
    try {
      await navigator.clipboard.writeText(tag.tap_url);
      setCopiedId(tag.tag_id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === tag.tag_id ? null : prev));
      }, 1800);
    } catch {
      setError('Could not copy to clipboard.');
    }
  };

  if (!token) {
    return (
      <div className="tags-home">
        <div className="tags-card tags-unlock">
          <h1 className="tags-section-title">NFC Tags</h1>
          <p>Enter the password to view active tags and create new ones.</p>
          {error && <p className="tags-error" role="alert">{error}</p>}
          <form onSubmit={handleUnlock} className="tags-unlock-form">
            <input
              type="password"
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="Password"
              className="tags-input"
              autoFocus
            />
            <button type="submit" className="tags-primary-btn" disabled={!tokenInput.trim()}>
              Unlock
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="tags-home">
      <div className="tags-shell">
        <header className="tags-header">
          <h1>NFC Tags</h1>
          <button type="button" onClick={handleLock} className="tags-subtle-btn">
            Lock
          </button>
        </header>

        <section className="tags-card">
          <h2 className="tags-section-title">Create a new tag</h2>
          <form onSubmit={handleCreate} className="tags-create-form">
            <div className="tags-kind-toggle" role="group" aria-label="Tag kind">
              <button
                type="button"
                className={`tags-kind-btn${kind === 'gift' ? ' is-active' : ''}`}
                onClick={() => setKind('gift')}
              >
                Gift
              </button>
              <button
                type="button"
                className={`tags-kind-btn${kind === 'artwork' ? ' is-active' : ''}`}
                onClick={() => setKind('artwork')}
              >
                Artwork
              </button>
            </div>
            <input
              type="text"
              value={customId}
              onChange={(e) => setCustomId(e.target.value)}
              placeholder="Custom ID (optional)"
              pattern="[A-Za-z0-9_-]{3,32}"
              title="3 to 32 letters, numbers, dashes, or underscores"
              className="tags-input"
            />
            <button type="submit" className="tags-primary-btn" disabled={creating}>
              {creating ? 'Creating…' : 'New tag'}
            </button>
          </form>
          {error && <p className="tags-error" role="alert">{error}</p>}
        </section>

        <section>
          <h2 className="tags-section-title" style={{ marginBottom: 12 }}>
            <span>Tags</span>
            <span className="tags-count">{loading ? 'Loading…' : `${tags.length}`}</span>
          </h2>

          {!loading && tags.length === 0 ? (
            <p className="tags-empty">No tags yet. Create one above to get a tap URL.</p>
          ) : (
            <ul className="tags-list">
              {tags.map((tag) => (
                <li key={tag.tag_id} className={`tag-row${tag.tag_id === newestId ? ' is-new' : ''}`}>
                  <div className="tag-meta">
                    <div className="tag-top">
                      <span className={`tag-title${tag.title ? '' : ' is-unclaimed'}`}>
                        {tag.title ?? 'Unclaimed'}
                      </span>
                      <span className="tag-pill">{tag.kind}</span>
                      <span className={`tag-pill${tag.status === 'active' ? ' is-active' : ''}`}>
                        {tag.status}
                      </span>
                    </div>
                    <span className="tag-url">{tag.tap_url}</span>
                  </div>
                  <div className="tag-actions">
                    {tag.kind === 'gift' && tag.status === 'active' && tag.item_id && (
                      <button
                        type="button"
                        onClick={() => void handleLinkTag(tag)}
                        disabled={linkingId !== null}
                        className="tag-action-btn"
                      >
                        {linkingId === tag.tag_id ? 'Adding…' : '+ Add tag'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleCopy(tag)}
                      className={`tag-action-btn${copiedId === tag.tag_id ? ' is-copied' : ''}`}
                    >
                      {copiedId === tag.tag_id ? 'Copied' : 'Copy URL'}
                    </button>
                    <Link to={`/t/${encodeURIComponent(tag.tag_id)}`} className="tag-action-link">
                      Open
                    </Link>
                    <button
                      type="button"
                      onClick={() => void handleDelete(tag)}
                      onBlur={() => setConfirmDeleteId((prev) => (prev === tag.tag_id ? null : prev))}
                      disabled={deletingId !== null}
                      className={`tag-action-btn tag-delete-btn${confirmDeleteId === tag.tag_id ? ' is-confirming' : ''}`}
                    >
                      {deletingId === tag.tag_id ? 'Deleting…' : confirmDeleteId === tag.tag_id ? 'Confirm?' : 'Delete'}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
