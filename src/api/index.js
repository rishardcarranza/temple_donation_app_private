import axios from 'axios'
import { useAuthStore } from '@/stores/auth'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL
})

let isRefreshing = false
let refreshSubscribers = []

const AUTH_ENDPOINTS = ['/auth/login', '/auth/refresh', '/auth/logout']

function isAuthEndpoint(url = '') {
  return AUTH_ENDPOINTS.some((path) => url.endsWith(path))
}

function onRefreshed(token) {
  refreshSubscribers.forEach(({ resolve }) => resolve(token))
  refreshSubscribers = []
}

function onRefreshFailed(error) {
  refreshSubscribers.forEach(({ reject }) => reject(error))
  refreshSubscribers = []
}

function retryWithToken(request, token) {
  request.headers.Authorization = `Bearer ${token}`
  return api.request(request)
}

api.interceptors.request.use(
  (config) => {
    const auth = useAuthStore()
    if (auth.token) {
      config.headers.Authorization = `Bearer ${auth.token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config

    // Endpoints de auth nunca disparan refresh ni se encolan (evita deadlock)
    if (!originalRequest || isAuthEndpoint(originalRequest.url)) {
      return Promise.reject(error)
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          refreshSubscribers.push({ resolve, reject })
        }).then((token) => retryWithToken(originalRequest, token))
      }

      isRefreshing = true
      const auth = useAuthStore()
      const usedToken = originalRequest.headers?.Authorization?.replace('Bearer ', '')

      try {
        const refreshed = await auth.refresh()
        // refresh() devuelve false si el guard del router ya refrescó: usar el token nuevo
        if (refreshed || (auth.token && auth.token !== usedToken)) {
          onRefreshed(auth.token)
          return retryWithToken(originalRequest, auth.token)
        }
        onRefreshFailed(error)
      } catch (e) {
        onRefreshFailed(e)
      } finally {
        isRefreshing = false
      }

      // refresh falló (logout() limpia sesión de forma async): ir a login,
      // salvo que el guard del router siga refrescando en paralelo
      if (!auth.isRefreshing) {
        window.location.hash = '#/login'
      }
    }

    return Promise.reject(error)
  }
)

export default {
  auth: {
    login: (username, password) => api.post('/auth/login', { username, password }),
    refresh: (refreshToken) => api.post('/auth/refresh', { refresh_token: refreshToken }),
    logout: (token) => api.post('/auth/logout', null, {
      headers: { Authorization: `Bearer ${token}` }
    })
  },
  public: {
    getInfo: () => api.get('/public/info'),
    getVersion: () => api.get('/version')
  },
  users: {
    getMe: () => api.get('/users/me'),
    getAll: (params) => api.get('/users', { params })
  },
  members: {
    getAll: (params) => api.get('/members', { params }),
    getById: (id) => api.get(`/members/${id}`),
    create: (data) => api.post('/members', data),
    update: (id, data) => api.patch(`/members/${id}`, data),
    delete: (id) => api.delete(`/members/${id}`)
  },
  periods: {
    getAll: () => api.get('/periods'),
    getActive: () => api.get('/periods/active'),
    create: (data) => api.post('/periods', data),
    setActive: (month) => api.put(`/periods/${month}/activate`)
  },
  donations: {
    getAll: (params) => api.get('/donations', { params }),
    getById: (id) => api.get(`/donations/${id}`),
    create: (data) => api.post('/donations', data),
    approve: (id) => api.patch(`/donations/${id}/approve`),
    reject: (id, motivo) => api.patch(`/donations/${id}/reject`, { motivo }),
    getProgress: (month) => api.get('/donations/progress', { params: { month } }),
    getReport: (month) => api.get('/donations/report', { params: { month } }),
    getByMember: (memberId) => api.get('/donations/by-member', { params: { member_id: memberId } }),
    getTopMembers: (month) => api.get('/donations/top-members', { params: { month } }),
    getAccumulated: (month) => api.get('/donations/accumulated', { params: { month } }),
    getStats: (month) => api.get("/donations/stats", { params: { month } }),
    getLast6Months: () => api.get("/donations/last-6-months"),
    updateStatus: (id, data) => api.patch(`/donations/${id}/status`, data)
  },
  settings: {
    get: () => api.get('/settings'),
    update: (data) => api.patch('/settings', data)
  }
}