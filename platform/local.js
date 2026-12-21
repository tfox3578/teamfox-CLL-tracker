/* Field Tracker: local platform (step 2 of the Azure move).
   Gives the app the same four services it gets inside Claude (db, user, assets, downloads)
   but keeps everything in this browser (IndexedDB). No sign-in, no server.
   Later an azure.js with the same shape replaces this file and the app code stays the same.

   db:        collection(path).get() / .onSnapshot(cb, err) / .add(doc)
              doc(path).set(doc) / .update(partial, deep merge) / .delete()
   user:      me(), can('data.write'), canEdit(), profiles(ids)
   assets:    upload(file) -> {id, sizeBytes, contentType}; files are served at /_blob/<id> by sw.js
   downloads: save({filename, data}) */
(function () {
  const DBN = 'ft-local';
  const q = new URLSearchParams(location.search);
  const LS = {
    get: (k, d) => { try { return localStorage.getItem(k) ?? d } catch { return d } },
    set: (k, v) => { try { localStorage.setItem(k, v) } catch {} }
  };
  if (q.get('role')) LS.set('ft-role', q.get('role'));
  const role = () => LS.get('ft-role', 'mgr');
  /* ---------- Microsoft sign-in (Entra app "TF Team Fox Field Tracker") ----------
     Uses MSAL (vendor/msal-browser.min.js). Signed in, the app uses your work account's name and id;
     signed out, it falls back to the local name box. Data still lives in this browser either way. */
  const MS = { clientId: '823a8b66-1708-4fad-8846-e6f08679f2d1', tenant: 'ab83f39f-8944-43e1-a3e5-a7307f27e7a1', scopes: ['User.Read', 'Mail.ReadWrite', 'Sites.ReadWrite.All'], origin: 'http://localhost:3000' };
  let pca = null, acct = null, authErr = '';
  const authReady = (async () => {
    if (!window.msal) { authErr = 'Sign-in library did not load.'; return }
    try {
      pca = new msal.PublicClientApplication({ auth: { clientId: MS.clientId, authority: 'https://login.microsoftonline.com/' + MS.tenant, redirectUri: location.origin, OIDCOptions: { serverResponseType: 'query' } }, cache: { cacheLocation: 'localStorage' } });
      await pca.initialize();
      const r = await pca.handleRedirectPromise();
      acct = (r && r.account) || pca.getActiveAccount() || pca.getAllAccounts()[0] || null;
      if (acct) pca.setActiveAccount(acct);
    } catch (e) { authErr = (e && (e.errorMessage || e.message)) || String(e); console.warn('Microsoft sign-in problem', e) }
  })();
  const signIn = () => pca && pca.loginRedirect({ scopes: MS.scopes, prompt: 'select_account' });
  const signOut = () => pca && acct && pca.logoutRedirect({ account: acct, onRedirectNavigate: () => false }).then(() => location.reload());
  const token = async scopes => {
    await authReady; if (!acct) throw new Error('Sign in with Microsoft first.');
    try { return (await pca.acquireTokenSilent({ account: acct, scopes })).accessToken }
    catch (e) { if (e instanceof msal.InteractionRequiredAuthError) { await pca.acquireTokenRedirect({ account: acct, scopes }); return new Promise(() => {}) } throw e }
  };
  const graph = async (path, opts = {}) => {
    const t = await token(opts.scopes || ['User.Read']);
    const r = await fetch('https://graph.microsoft.com/v1.0' + path, { method: opts.method || 'GET', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }, body: opts.body ? JSON.stringify(opts.body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && j.error.message) || ('Microsoft Graph error ' + r.status));
    return j;
  };
  window.FTAuth = { ready: authReady, account: () => acct, signIn, signOut, token, graph };

  const localId = () => { let id = LS.get('ft-uid'); if (!id) { id = 'local-' + Math.random().toString(36).slice(2, 10); LS.set('ft-uid', id) } return id };
  const myId = () => acct ? acct.localAccountId : localId();
  const myName = () => acct ? (acct.name || acct.username) : LS.get('ft-name', 'Me');

  /* ---------- IndexedDB ---------- */
  let idbP;
  const idb = () => idbP || (idbP = new Promise((res, rej) => {
    const r = indexedDB.open(DBN, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('blobs') };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  }));
  const tx = async (store, mode, fn) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(store, mode); const out = fn(t.objectStore(store)); t.oncomplete = () => res(out && out.result); t.onerror = () => rej(t.error) }) };

  /* All docs live in memory too, keyed by full path ("projects/p1/rooms/r1"). */
  let mem = null, loading = null;
  const load = () => loading || (loading = (async () => {
    mem = new Map(); const d = await idb();
    await new Promise(res => { const c = d.transaction('docs').objectStore('docs').openCursor(); c.onsuccess = () => { const k = c.result; if (k) { mem.set(k.key, k.value); k.continue() } else res() } });
  })());
  const parentOf = p => p.slice(0, p.lastIndexOf('/'));
  const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
  const merge = (t, s) => { for (const k in s) { const v = s[k]; if (v && typeof v === 'object' && !Array.isArray(v)) t[k] = merge(t[k] && typeof t[k] === 'object' && !Array.isArray(t[k]) ? t[k] : {}, v); else t[k] = v } return t };

  /* Listeners per collection path; other tabs hear changes through a BroadcastChannel. */
  const subs = new Map();
  const bc = 'BroadcastChannel' in self ? new BroadcastChannel(DBN) : null;
  const snap = c => ({ docs: [...mem].filter(([p]) => parentOf(p) === c).map(([p, v]) => ({ id: p.slice(c.length + 1), data: () => clone(v) })), metadata: { fromCache: false } });
  const notify = c => setTimeout(() => (subs.get(c) || []).forEach(f => { try { f.cb(snap(c)) } catch (e) { console.error(e) } }), 0);
  const write = async (path, val) => {
    await load();
    if (val === undefined) mem.delete(path); else mem.set(path, val);
    await tx('docs', 'readwrite', s => val === undefined ? s.delete(path) : s.put(val, path));
    notify(parentOf(path)); bc && bc.postMessage({ path, val });
  };
  bc && (bc.onmessage = async e => { await load(); const { path, val } = e.data || {}; if (!path) return; if (val === undefined) mem.delete(path); else mem.set(path, val); notify(parentOf(path)) });

  const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('').slice(0, 20);
  const err = (code, msg) => Object.assign(new Error(msg), { code });

  const db = {
    collection: c => ({
      get: async () => { await load(); return snap(c) },
      onSnapshot: (cb, onErr) => {
        const h = { cb }; (subs.get(c) || subs.set(c, []).get(c)).push(h);
        load().then(() => cb(snap(c))).catch(e => onErr && onErr(err('unavailable', e.message)));
        return () => { const a = subs.get(c) || []; const i = a.indexOf(h); if (i >= 0) a.splice(i, 1) };
      },
      add: async d => { const id = newId(); await write(c + '/' + id, clone(d)); return { id } }
    }),
    doc: p => ({
      get: async () => { await load(); const v = mem.get(p); return { id: p.slice(p.lastIndexOf('/') + 1), exists: v !== undefined, data: () => clone(v) } },
      set: async d => write(p, clone(d)),
      update: async d => { await load(); const cur = mem.get(p); if (cur === undefined) throw err('not-found', 'No document at ' + p); await write(p, merge(clone(cur), clone(d))) },
      delete: async () => write(p, undefined)
    })
  };

  const user = {
    me: async () => { await authReady; return { id: myId(), name: myName(), email: acct ? acct.username : '' } },
    can: async () => role() !== 'view',
    canEdit: async () => role() === 'mgr',
    profiles: async ids => { await authReady; return Object.fromEntries((ids || []).map(i => [i, { name: i === myId() ? myName() : (LS.get('ft-name:' + i) || 'Someone') }])) }
  };

  const assets = {
    upload: async f => { const id = 'L' + newId(); await tx('blobs', 'readwrite', s => s.put(f, id)); return { id, sizeBytes: f.size || 0, contentType: f.type || 'application/octet-stream' } }
  };

  const downloads = {
    save: async ({ filename, data }) => {
      const b = data instanceof Blob ? data : new Blob([data], { type: /\.csv$/i.test(filename) ? 'text/csv' : /\.json$/i.test(filename) ? 'application/json' : 'application/octet-stream' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = filename || 'download'; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 1000); return { ok: true };
    }
  };

  window.FTPlatform = { name: 'local', use: async n => ({ db, user, assets, downloads })[n] || null };

  /* Serve uploaded photos and schedules at /_blob/<id>, the same address the Claude build uses. */
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').then(() => {
    if (!navigator.serviceWorker.controller && !sessionStorage.getItem('ft-sw')) { sessionStorage.setItem('ft-sw', '1'); navigator.serviceWorker.ready.then(() => location.reload()) }
  }).catch(e => console.warn('Service worker not registered', e));

  /* ---------- Local mode bar: role, name, sample data, backup ---------- */
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const exportAll = async () => { await load(); const out = {}; for (const [p, v] of mem) { const c = parentOf(p); (out[c] = out[c] || {})[p.slice(c.length + 1)] = v } return out };
  const importAll = async data => { for (const c in data) for (const id in data[c]) await write(c + '/' + id, data[c][id]) };
  addEventListener('DOMContentLoaded', async () => {
    await authReady;
    const b = document.createElement('div'); b.id = 'ftLocalBar';
    b.style.cssText = 'background:#00543c;color:#fff;font:600 13px/1.3 Inter,system-ui,sans-serif;padding:7px 12px;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;justify-content:center';
    const R = (r, t) => `<a href="?role=${r}${location.hash}" style="color:#fff;${r === role() ? 'text-decoration:underline;font-weight:800' : 'opacity:.8'}">${t}</a>`;
    const btn = (id, t) => `<button id="${id}" type="button" style="font:inherit;background:#fff2;color:#fff;border:1px solid #fff6;border-radius:6px;padding:2px 8px;cursor:pointer">${t}</button>`;
    b.innerHTML = `<span>LOCAL MODE: saved in this browser only</span><span>View as: ${R('mgr', 'Manager')} · ${R('crew', 'Crew')} · ${R('view', 'Stakeholder')}</span>
      ${acct ? `<span>Signed in: ${esc(acct.name || '')} (${esc(acct.username || '')})</span>${btn('ftDraft', 'Test Outlook draft')}${btn('ftOut', 'Sign out')}` : `${btn('ftIn', 'Sign in with Microsoft')}<span>Name: <input id="ftName" value="${myName().replace(/"/g, '&quot;')}" style="font:inherit;color:#111;background:#fff;width:110px;border-radius:6px;border:0;padding:2px 6px"></span>`}${location.origin !== MS.origin ? `<span style="background:#b42318;padding:2px 6px;border-radius:6px">Sign-in only works at ${MS.origin}</span>` : ''}${authErr ? `<span style="background:#b42318;padding:2px 6px;border-radius:6px">Sign-in: ${esc(authErr.slice(0, 120))}</span>` : ''}
      ${btn('ftSample', 'Load sample job')}${btn('ftExport', 'Backup')}${btn('ftImport', 'Restore')}${btn('ftErase', 'Erase all')}`;
    document.body.prepend(b);
    const $ = s => b.querySelector(s);
    $('#ftIn') && ($('#ftIn').onclick = () => signIn());
    $('#ftOut') && ($('#ftOut').onclick = () => signOut());
    $('#ftDraft') && ($('#ftDraft').onclick = async e => {
      const t = e.target; t.disabled = true; t.textContent = 'Creating draft…';
      try {
        const m = await graph('/me/messages', { method: 'POST', scopes: ['Mail.ReadWrite'], body: { subject: 'Field Tracker test draft', body: { contentType: 'HTML', content: '<p>This is a test draft from Field Tracker (local mode). It was created in your Drafts folder and was not sent. You can delete it.</p>' } } });
        t.textContent = 'Draft created ✓'; alert('Done. A draft called "Field Tracker test draft" is in your Outlook Drafts folder. Nothing was sent. You can delete it.' + (m.webLink ? '' : ''));
      } catch (er) { t.disabled = false; t.textContent = 'Test Outlook draft'; alert('Could not create the draft: ' + er.message) }
    });
    $('#ftName') && $('#ftName').addEventListener('change', e => { LS.set('ft-name', e.target.value.trim() || 'Me'); LS.set('ft-name:' + myId(), e.target.value.trim() || 'Me') });
    $('#ftSample').onclick = async () => { const r = await fetch('sample.json'); if (!r.ok) return alert('sample.json is missing'); await importAll(await r.json()); location.hash = 'p-p8lad6ocfqo0wix3gv9h' };
    $('#ftExport').onclick = async () => downloads.save({ filename: 'field-tracker-backup-' + new Date().toISOString().slice(0, 10) + '.json', data: JSON.stringify(await exportAll(), null, 1) });
    $('#ftImport').onclick = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json'; i.onchange = async () => { try { await importAll(JSON.parse(await i.files[0].text())); alert('Restored.') } catch (e) { alert('Could not restore: ' + e.message) } }; i.click() };
    $('#ftErase').onclick = async () => { if (!confirm('Erase every project, photo and setting saved in this browser?')) return; await load(); for (const p of [...mem.keys()]) await write(p, undefined); await tx('blobs', 'readwrite', s => s.clear()); location.hash = ''; location.reload() };
  });
})();
