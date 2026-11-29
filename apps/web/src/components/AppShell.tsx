import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

/** Top bar + footer around artwork and fallback pages. The GiftBox and root pages render without it. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="app-container">
      <header className="app-topbar">
        <div className="topbar-inner">
          <Link to="/" className="brand-logo">
            <span className="logo-text">NFC Tags</span>
          </Link>
        </div>
      </header>

      <main className="main-content">{children}</main>
    </div>
  );
}
