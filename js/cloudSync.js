// Lightweight Supabase Cloud Sync Client (zero external dependencies)
// Uses Supabase's PostgREST API directly over HTTPS.

import { DEFAULT_CLOUD_CONFIG } from './cloudConfig.js?v=2';

const CRED_STORAGE_KEY = 'chopin_studio_cloud_creds_v1';

export class CloudSyncClient {
  constructor() {
    this.config = this._loadConfig();
    this.status = this.isConfigured() ? 'idle' : 'local'; // 'local' | 'idle' | 'syncing' | 'synced' | 'error'
    this.lastError = '';
    this.statusListeners = new Set();
  }

  _loadConfig() {
    let saved = {};
    try {
      const raw = localStorage.getItem(CRED_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      saved = {};
    }
    return {
      supabaseUrl: (saved.supabaseUrl || DEFAULT_CLOUD_CONFIG.supabaseUrl || '').trim().replace(/\/+$/, ''),
      supabaseKey: (saved.supabaseKey || DEFAULT_CLOUD_CONFIG.supabaseKey || '').trim(),
      syncKey: (saved.syncKey || DEFAULT_CLOUD_CONFIG.syncKey || '').trim(),
    };
  }

  setConfig({ supabaseUrl, supabaseKey, syncKey }) {
    this.config = {
      supabaseUrl: (supabaseUrl || '').trim().replace(/\/+$/, ''),
      supabaseKey: (supabaseKey || '').trim(),
      syncKey: (syncKey || '').trim(),
    };
    try {
      localStorage.setItem(CRED_STORAGE_KEY, JSON.stringify(this.config));
    } catch {
      // ignore
    }
    this._setStatus(this.isConfigured() ? 'idle' : 'local');
  }

  disconnect() {
    this.config = { supabaseUrl: '', supabaseKey: '', syncKey: '' };
    try {
      localStorage.removeItem(CRED_STORAGE_KEY);
    } catch {
      // ignore
    }
    this._setStatus('local');
  }

  isConfigured() {
    return Boolean(this.config.supabaseUrl && this.config.supabaseKey && this.config.syncKey);
  }

  onStatusChange(fn) {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  _setStatus(status, errMsg = '') {
    this.status = status;
    this.lastError = errMsg;
    this.statusListeners.forEach((fn) => fn(status, errMsg));
  }

  _headers() {
    const h = {
      apikey: this.config.supabaseKey,
      'Content-Type': 'application/json',
    };
    // Only send Authorization Bearer for legacy JWT anon keys (eyJ...);
    // new sb_publishable_ keys authenticate via the apikey header alone.
    if (this.config.supabaseKey.startsWith('eyJ')) {
      h.Authorization = `Bearer ${this.config.supabaseKey}`;
    }
    return h;
  }

  async pull(pieceId) {
    if (!this.isConfigured()) return null;
    this._setStatus('syncing');
    try {
      const url = `${this.config.supabaseUrl}/rest/v1/practice_progress?sync_key=eq.${encodeURIComponent(this.config.syncKey)}&piece_id=eq.${encodeURIComponent(pieceId)}&select=data,updated_at`;
      const resp = await fetch(url, { headers: this._headers() });
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${txt.slice(0, 120)}`);
      }
      const rows = await resp.json();
      this._setStatus('synced');
      if (Array.isArray(rows) && rows.length > 0 && rows[0].data) {
        return { data: rows[0].data, updatedAt: rows[0].updated_at };
      }
      return null;
    } catch (err) {
      this._setStatus('error', err.message);
      throw err;
    }
  }

  async push(pieceId, dataObj) {
    if (!this.isConfigured()) return false;
    this._setStatus('syncing');
    try {
      const url = `${this.config.supabaseUrl}/rest/v1/practice_progress?on_conflict=sync_key,piece_id`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          ...this._headers(),
          Prefer: 'resolution=merge-duplicates,return=minimal',
        },
        body: JSON.stringify({
          sync_key: this.config.syncKey,
          piece_id: pieceId,
          data: dataObj,
          updated_at: new Date().toISOString(),
        }),
      });
      if (!resp.ok) {
        const txt = await resp.text();
        throw new Error(`HTTP ${resp.status}: ${txt.slice(0, 120)}`);
      }
      this._setStatus('synced');
      return true;
    } catch (err) {
      this._setStatus('error', err.message);
      throw err;
    }
  }
}
