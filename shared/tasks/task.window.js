const startOfServerDay = () => {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

const resolveSince = (rawValue) => {
  const parsed = new Date(rawValue)
  return Number.isNaN(parsed.getTime()) ? startOfServerDay() : parsed
}

const buildTaskFilter = ({ since, incompleteFilter }) => ({
  $or: [{ updatedAt: { $gte: since } }, incompleteFilter],
})

module.exports = { resolveSince, buildTaskFilter }