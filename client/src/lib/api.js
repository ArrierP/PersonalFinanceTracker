const API_BASE = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '')
const ACCESS_KEY = 'pft_access_token'
const REFRESH_KEY = 'pft_refresh_token'

let refreshTask = null

function getStoredToken(key) {
  return typeof window === 'undefined' ? null : window.localStorage.getItem(key)
}

export function hasSession() {
  return Boolean(getStoredToken(ACCESS_KEY) || getStoredToken(REFRESH_KEY))
}

export function saveTokens({ access_token: accessToken, refresh_token: refreshToken }) {
  window.localStorage.setItem(ACCESS_KEY, accessToken)
  window.localStorage.setItem(REFRESH_KEY, refreshToken)
}

export function clearTokens() {
  if (typeof window === 'undefined') return
  window.localStorage.removeItem(ACCESS_KEY)
  window.localStorage.removeItem(REFRESH_KEY)
}

function announceExpiredSession() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event('pft:session-expired'))
  }
}

function buildUrl(path, params) {
  const query = new URLSearchParams()
  Object.entries(params || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.set(key, String(value))
    }
  })
  const suffix = query.toString()
  return `${API_BASE}${path}${suffix ? `?${suffix}` : ''}`
}

async function responseError(response) {
  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  const detail = payload?.detail
  const message =
    payload?.message ||
    (Array.isArray(detail)
      ? detail.map((item) => item.msg || item.message || 'Dữ liệu không hợp lệ').join(', ')
      : detail) ||
    `Yêu cầu thất bại (${response.status})`
  const error = new Error(typeof message === 'string' ? message : 'Đã xảy ra lỗi.')
  error.status = response.status
  return error
}

async function performRequest(path, options = {}, config = {}) {
  const { auth = true, canRefresh = true, responseType = 'json', params } = config
  const headers = new Headers(options.headers || {})
  const token = getStoredToken(ACCESS_KEY)

  if (auth && token) headers.set('Authorization', `Bearer ${token}`)
  if (options.body && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json')
  }

  const response = await fetch(buildUrl(path, params), { ...options, headers })

  if (
    response.status === 401 &&
    auth &&
    canRefresh &&
    getStoredToken(REFRESH_KEY)
  ) {
    const refreshed = await refreshSession()
    if (refreshed) {
      return performRequest(path, options, { ...config, canRefresh: false })
    }
    clearTokens()
    announceExpiredSession()
  }

  if (!response.ok) throw await responseError(response)
  if (response.status === 204) return null
  return responseType === 'blob' ? response.blob() : response.json()
}

async function refreshSession() {
  if (!getStoredToken(REFRESH_KEY)) return false
  if (!refreshTask) {
    refreshTask = performRequest(
      '/auth/refresh',
      {
        method: 'POST',
        body: JSON.stringify({ refresh_token: getStoredToken(REFRESH_KEY) }),
      },
      { auth: false, canRefresh: false },
    )
      .then((tokens) => {
        saveTokens(tokens)
        return true
      })
      .catch(() => false)
      .finally(() => {
        refreshTask = null
      })
  }
  return refreshTask
}

function postJson(path, payload, config) {
  return performRequest(
    path,
    { method: 'POST', body: JSON.stringify(payload) },
    config,
  )
}

export const api = {
  auth: {
    login: (payload) => postJson('/auth/login', payload, { auth: false }),
    register: (payload) => postJson('/auth/register', payload, { auth: false }),
    me: () => performRequest('/auth/me'),
    async logout() {
      const currentRefreshToken = getStoredToken(REFRESH_KEY)
      if (!currentRefreshToken) {
        clearTokens()
        return
      }

      const logoutRequest = () =>
        postJson(
          '/auth/logout',
          { refresh_token: getStoredToken(REFRESH_KEY) },
          { canRefresh: false },
        )

      try {
        try {
          await logoutRequest()
        } catch (error) {
          if (error.status !== 401 || !(await refreshSession())) throw error
          await logoutRequest()
        }
      } finally {
        clearTokens()
      }
    },
  },
  transactions: {
    list: (params = {}) =>
      performRequest('/transactions/', {}, { params }),
    get: (id) => performRequest(`/transactions/${id}`),
    create: (payload) => postJson('/transactions/', payload),
    remove: (id) =>
      performRequest(`/transactions/${id}`, { method: 'DELETE' }),
    importFile(file) {
      const formData = new FormData()
      formData.append('file', file)
      return performRequest('/transactions/import-file', {
        method: 'POST',
        body: formData,
      })
    },
    exportFile: (params = {}) =>
      performRequest(
        '/transactions/export-file',
        {},
        { params, responseType: 'blob' },
      ),
  },
  categories: {
    list: (type) =>
      performRequest('/categories/', {}, { params: type ? { type } : {} }),
    create: (payload) => postJson('/categories/', payload),
    update: (id, payload) =>
      performRequest(`/categories/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    remove: (id) =>
      performRequest(`/categories/${id}`, { method: 'DELETE' }),
  },
  budgets: {
    list: (params = {}) => performRequest('/budgets/', {}, { params }),
    get: (id) => performRequest(`/budgets/${id}`),
    create: (payload) => postJson('/budgets/', payload),
    update: (id, payload) =>
      performRequest(`/budgets/${id}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    remove: (id) => performRequest(`/budgets/${id}`, { method: 'DELETE' }),
    progress: (id) => performRequest(`/budgets/${id}/progress`),
  },
  analytics: {
    summary: (params = {}) =>
      performRequest('/analytics/summary', {}, { params }),
    categoryBreakdown: (params = {}) =>
      performRequest('/analytics/category-breakdown', {}, { params }),
    spendingTrends: (params = {}) =>
      performRequest('/analytics/spending-trends', {}, { params }),
  },
}
