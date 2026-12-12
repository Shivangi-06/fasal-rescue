async function call(path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(path, {
      method,
      headers: body ? { 'content-type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    const err = new Error('network');
    err.code = 'network';
    throw err;
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.code = data.error;
    throw err;
  }
  return data;
}

export const partner = {
  roster: () => call('/api/provider/roster'),
  jobs: (pid) => call(`/api/provider/${pid}/jobs`),
  answer: (pid, jobId, body) => call(`/api/provider/${pid}/jobs/${jobId}`, { method: 'POST', body }),
};

export const api = {
  meta: () => call('/api/meta'),
  providers: () => call('/api/providers'),
  createSession: (lang) => call('/api/sessions', { method: 'POST', body: { lang } }),
  getSession: (id) => call(`/api/sessions/${id}`),
  setLang: (id, lang) => call(`/api/sessions/${id}`, { method: 'PATCH', body: { lang } }),
  setSpeak: (id, speak) => call(`/api/sessions/${id}`, { method: 'PATCH', body: { speak } }),
  setProfile: (id, profile) => call(`/api/sessions/${id}`, { method: 'PATCH', body: { profile } }),
  translate: (to, items) => call('/api/translate', { method: 'POST', body: { to, items } }),
  impact: () => call('/api/impact'),
  forget: (id) => call(`/api/sessions/${id}`, { method: 'DELETE' }),
  weather: (id) => call(`/api/sessions/${id}/weather`),
  send: (id, text, via) => call(`/api/sessions/${id}/messages`, { method: 'POST', body: via === 'tile' ? { text, tile: true } : via ? { text, via } : { text } }),
  simulateCancel: (id) => call(`/api/sessions/${id}/simulate-cancel`, { method: 'POST', body: {} }),
  setLocation: (id, lat, lng) => call(`/api/sessions/${id}/location`, { method: 'POST', body: { lat, lng } }),
  photo: (id, image, thumb, text, ocr) => call(`/api/sessions/${id}/photo`, { method: 'POST', body: { image, thumb, text, ocr } }),
  network: (id) => call(`/api/sessions/${id}/network`),
};

export const sections = {
  open: (id, section) => call(`/api/sessions/${id}/section`, { method: 'POST', body: { section } }),
};

export const mitra = {
  arzi: (text, lang) => call('/api/mitra/arzi', { method: 'POST', body: { text, lang } }),
  bookings: (text, lang) => call('/api/mitra/bookings', { method: 'POST', body: { text, lang } }),
  cards: (ids) => call('/api/mitra/cards', { method: 'POST', body: { ids } }),
  confirm: (ids) => call('/api/mitra/confirm', { method: 'POST', body: { ids } }),
};
