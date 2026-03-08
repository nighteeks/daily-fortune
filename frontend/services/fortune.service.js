import { request } from './api'

export const getTodayFortune = () => request('/fortune/today')
