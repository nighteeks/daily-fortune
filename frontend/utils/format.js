export const formatDate = (date = new Date()) => {
  const d = new Date(date)
  return d.toISOString().slice(0, 10)
}
