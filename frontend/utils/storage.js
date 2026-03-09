export const setToken = (token) => uni.setStorageSync('token', token)
export const getToken = () => uni.getStorageSync('token')
export const clearToken = () => uni.removeStorageSync('token')
