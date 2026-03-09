import { defineStore } from 'pinia'

export const useFortuneStore = defineStore('fortune', {
  state: () => ({
    today: null
  })
})
