// API-Client für das eigene Backend. Die Schnittstelle (entities.X.list/filter/…)
// stammt noch aus der Base44-Zeit, damit die Seiten unverändert bleiben konnten.

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';
const TOKEN_KEY = 'peerskills_access_token';

function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function authHeaders() {
  const token = getToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

// Auf diesen Endpunkten bedeutet 401 "falsches Passwort", nicht "Session
// abgelaufen" — ein Tippfehler beim Passwortwechsel darf nicht ausloggen.
const CREDENTIAL_ENDPOINTS = ['/auth/me', '/auth/login'];

async function apiFetch(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...authHeaders(), ...(options.headers || {}) },
  });

  if (res.status === 401 && !CREDENTIAL_ENDPOINTS.includes(path.split('?')[0])) {
    clearToken();
    const err = new Error('auth_required');
    err.status = 401;
    err.data = { type: 'auth_required' };
    throw err;
  }

  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const err = new Error(body.error || res.statusText);
    err.status = res.status;
    err.data = body;
    throw err;
  }

  return res.json();
}

// Entity name → URL segment mapping
// Base44 uses PascalCase; the server uses lowercase plural paths
const ENTITY_PATHS = {
  Course:               'courses',
  Booking:              'bookings',
  User:                 'users',
  CourseTemplate:       'coursetemplates',
  MonthlyStatSnapshot:  'monthlystatshots',
};

function makeEntityClient(entityName) {
  const seg = ENTITY_PATHS[entityName];

  return {
    list(sort) {
      const params = sort ? `?sort=${encodeURIComponent(sort)}` : '';
      return apiFetch(`/entities/${seg}${params}`);
    },

    filter(predicates, sort) {
      const p = new URLSearchParams();
      for (const [k, v] of Object.entries(predicates || {})) {
        if (v !== undefined && v !== null) p.set(k, v);
      }
      if (sort) p.set('sort', sort);
      const qs = p.toString();
      return apiFetch(`/entities/${seg}${qs ? '?' + qs : ''}`);
    },

    get(id) {
      return apiFetch(`/entities/${seg}/${id}`);
    },

    create(data) {
      return apiFetch(`/entities/${seg}`, {
        method: 'POST',
        body: JSON.stringify(data),
      });
    },

    update(id, data) {
      return apiFetch(`/entities/${seg}/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
    },

    delete(id) {
      return apiFetch(`/entities/${seg}/${id}`, { method: 'DELETE' });
    },

  };
}

export const localClient = {
  auth: {
    login(email, password) {
      return apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    },

    // Bot-Schutz: Token beim Öffnen des Formulars holen (siehe server/routes/auth.js)
    registerToken() {
      return apiFetch('/auth/register-token');
    },

    register(email, password, fullName, studienjahr, botCheck = {}) {
      return apiFetch('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ email, password, full_name: fullName, studienjahr, ...botCheck }),
      });
    },

    verifyEmail(code) {
      return apiFetch('/auth/verify-email', { method: 'POST', body: JSON.stringify({ code }) });
    },

    resendVerification() {
      return apiFetch('/auth/resend-verification', { method: 'POST' });
    },

    forgotPassword(email) {
      return apiFetch('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
    },

    resetPassword(token, password) {
      return apiFetch('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
    },

    me() {
      return apiFetch('/auth/me');
    },

    logout(redirectUrl) {
      clearToken();
      const target = redirectUrl || window.location.origin;
      window.location.href = target;
    },

    redirectToLogin(returnUrl) {
      sessionStorage.setItem('returnUrl', returnUrl || '/');
      window.location.href = '/login';
    },

    // Nach einem Passwortwechsel schickt der Server einen neuen Login mit
    // (alle älteren sind damit ungültig).
    async updateMe(data) {
      const { token, ...user } = await apiFetch('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(data),
      });
      if (token) saveToken(token);
      return user;
    },
  },

  entities: {
    Course:              makeEntityClient('Course'),
    Booking:             makeEntityClient('Booking'),
    User:                makeEntityClient('User'),
    CourseTemplate:      makeEntityClient('CourseTemplate'),
    MonthlyStatSnapshot: makeEntityClient('MonthlyStatSnapshot'),
  },

  // Bearbeitbare Inhalte der Infoseiten (Admin-Bereich «Inhalte»).
  // get() ist öffentlich, save() und reset() nur für Admins.
  content: {
    get(key) {
      return apiFetch(`/content/${key}`);
    },
    save(key, value) {
      return apiFetch(`/content/${key}`, {
        method: 'PUT',
        body: JSON.stringify({ value }),
      });
    },
    reset(key) {
      return apiFetch(`/content/${key}`, { method: 'DELETE' });
    },
  },

  // Kategorien (Kursarten). list() öffentlich, nur aktive; listAll() und
  // Änderungen nur für Admins.
  categories: {
    list() {
      return apiFetch('/categories');
    },
    listAll() {
      return apiFetch('/categories?all=1');
    },
    create(data) {
      return apiFetch('/categories', { method: 'POST', body: JSON.stringify(data) });
    },
    update(name, data) {
      return apiFetch(`/categories/${encodeURIComponent(name)}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
    remove(name) {
      return apiFetch(`/categories/${encodeURIComponent(name)}`, { method: 'DELETE' });
    },
  },

  // Kursrechte einer Person ersetzen (nur Admins)
  userCategories: {
    set(userId, categories) {
      return apiFetch(`/entities/users/${encodeURIComponent(userId)}/categories`, {
        method: 'PUT',
        body: JSON.stringify({ categories }),
      });
    },
  },

  // Interne Stellenausschreibungen. Lesen mit Login, Ändern nur mit Recht «Jobs».
  jobs: {
    list({ all = false } = {}) {
      return apiFetch(all ? '/jobs?all=1' : '/jobs');
    },
    get(id) {
      return apiFetch(`/jobs/${encodeURIComponent(id)}`);
    },
    create(data) {
      return apiFetch('/jobs', { method: 'POST', body: JSON.stringify(data) });
    },
    update(id, data) {
      return apiFetch(`/jobs/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(data) });
    },
    remove(id) {
      return apiFetch(`/jobs/${encodeURIComponent(id)}`, { method: 'DELETE' });
    },
  },

  // Bilder für die Infoseiten (Teamfotos, Partner-Logos). upload() nur für
  // Admins mit «Inhalte bearbeiten», liefert { url } zum Eintragen in den Inhalt.
  images: {
    upload(blob) {
      return apiFetch('/images', {
        method: 'POST',
        headers: { 'Content-Type': blob.type },
        body: blob,
      });
    },
  },
};
