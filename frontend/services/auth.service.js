import { request } from './api'

export const login = (payload) => request('/auth/login', 'POST', payload)
