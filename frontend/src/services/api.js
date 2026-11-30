import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('clinic-token')
  if (token) config.headers.Authorization = `Bearer ${token}`

  // FormData harus dikirim sebagai multipart dengan boundary dari browser.
  // Content-Type bawaan application/json dinonaktifkan agar Axios tidak
  // mengubah FormData menjadi JSON dan browser dapat menentukan boundary.
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    if (typeof config.headers?.set === 'function') {
      config.headers.set('Content-Type', false)
    } else {
      config.headers['Content-Type'] = false
    }
  }

  return config
})

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && !error.config?.url?.endsWith('/auth/login')) {
      localStorage.removeItem('clinic-token')
      localStorage.removeItem('clinic-user')
      window.dispatchEvent(new Event('clinic:unauthorized'))
    }
    return Promise.reject(error)
  },
)

export default api
