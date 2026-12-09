// Tiny JSON-file session store so conversations survive a page reload or server restart.
// Only transcribed text is stored — never raw audio.
import fs from 'node:fs';
import path from 'node:path';

const MAX_SESSIONS = 500;
const TTL_MS = 1000 * 60 * 60 * 24 * 3; // 3 days

export class SessionStore {
  constructor(file) {
    this.file = file;
    this.sessions = new Map();
    this.timer = null;
    if (file) {
      try {
        const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
        for (const s of raw) this.sessions.set(s.id, s);
      } catch {
        /* first run or unreadable file: start empty */
      }
    }
  }

  get(id) {
    return this.sessions.get(id) || null;
  }

  all() {
    this.prune();
    return [...this.sessions.values()];
  }

  // the farmer asked to erase their data: drop it from memory and from the file
  remove(id) {
    const had = this.sessions.delete(id);
    if (had) this.flushSoon();
    return had;
  }

  save(session) {
    this.sessions.set(session.id, session);
    this.prune();
    this.flushSoon();
    return session;
  }

  prune() {
    const now = Date.now();
    for (const [id, s] of this.sessions) if (now - s.updatedAt > TTL_MS) this.sessions.delete(id);
    if (this.sessions.size > MAX_SESSIONS) {
      const oldest = [...this.sessions.values()].sort((a, b) => a.updatedAt - b.updatedAt).slice(0, this.sessions.size - MAX_SESSIONS);
      for (const s of oldest) this.sessions.delete(s.id);
    }
  }

  flushSoon() {
    if (!this.file || this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      try {
        fs.mkdirSync(path.dirname(this.file), { recursive: true });
        fs.writeFileSync(this.file, JSON.stringify([...this.sessions.values()]));
      } catch (err) {
        console.warn('[store] could not persist sessions:', err.message);
      }
    }, 300);
    this.timer.unref?.();
  }
}
