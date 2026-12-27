/**
 * Conflict Prevention Engine
 *
 * Checks a candidate booking against existing bookings (excluding itself when editing):
 * 1. Hard Conflict:
 *    Date ranges overlap (startA <= endB && endA >= startB) AND
 *    (either booking is all-day/multi-day OR time ranges overlap: startTimeA < endTimeB && endTimeA > startTimeB)
 *    -> Returns hardConflicts[] (blocks save unless allow_overlap = true with overlap_reason)
 * 2. Soft Warning:
 *    Same day (or overlapping day) with non-overlapping times
 *    -> Returns softWarnings[] with gap in minutes between jobs (does NOT block save)
 */

function toMinutes(timeStr) {
  if (!timeStr) return null
  const parts = timeStr.slice(0, 5).split(':').map(Number)
  if (parts.length < 2 || Number.isNaN(parts[0]) || Number.isNaN(parts[1])) {
    return null
  }
  return parts[0] * 60 + parts[1]
}

export function formatGap(minutes) {
  if (minutes <= 0) return '0 นาที'
  const hrs = Math.floor(minutes / 60)
  const mins = minutes % 60
  if (hrs > 0 && mins > 0) return `${hrs} ชม. ${mins} นาที`
  if (hrs > 0) return `${hrs} ชม.`
  return `${mins} นาที`
}

export function checkBookingConflicts(candidate, existingBookings = []) {
  const hardConflicts = []
  const softWarnings = []

  if (!candidate?.start_date || !candidate?.end_date) {
    return { hardConflicts, softWarnings }
  }

  const candStart = candidate.start_date
  const candEnd = candidate.end_date
  const candIsMultiOrAllDay =
    Boolean(candidate.is_all_day) || candStart !== candEnd

  const candStartMin = toMinutes(candidate.start_time)
  const candEndMin = toMinutes(candidate.end_time)

  for (const other of existingBookings) {
    if (candidate.id && other.id === candidate.id) continue
    if (!other.start_date || !other.end_date) continue

    // Check date overlap
    const datesOverlap =
      candStart <= other.end_date && candEnd >= other.start_date
    if (!datesOverlap) continue

    const otherIsMultiOrAllDay =
      Boolean(other.is_all_day) || other.start_date !== other.end_date

    // If either is all-day or multi-day, or if time is missing on either side -> Hard Conflict
    const otherStartMin = toMinutes(other.start_time)
    const otherEndMin = toMinutes(other.end_time)

    if (
      candIsMultiOrAllDay ||
      otherIsMultiOrAllDay ||
      candStartMin === null ||
      candEndMin === null ||
      otherStartMin === null ||
      otherEndMin === null
    ) {
      hardConflicts.push({
        booking: other,
        timeLabel: other.is_all_day
          ? 'เต็มวัน'
          : `${(other.start_time || '').slice(0, 5)} - ${(other.end_time || '').slice(0, 5)}`,
      })
      continue
    }

    // Both are single-day with explicit start_time and end_time
    const timesOverlap =
      candStartMin < otherEndMin && candEndMin > otherStartMin
    if (timesOverlap) {
      hardConflicts.push({
        booking: other,
        timeLabel: `${other.start_time.slice(0, 5)} - ${other.end_time.slice(0, 5)}`,
      })
    } else {
      // Same day, non-overlapping times -> Soft Warning with gap
      let gapMinutes = 0
      if (candEndMin <= otherStartMin) {
        gapMinutes = otherStartMin - candEndMin
      } else if (otherEndMin <= candStartMin) {
        gapMinutes = candStartMin - otherEndMin
      }
      softWarnings.push({
        booking: other,
        gapMinutes,
        gapLabel: formatGap(gapMinutes),
        timeLabel: `${other.start_time.slice(0, 5)} - ${other.end_time.slice(0, 5)}`,
      })
    }
  }

  return { hardConflicts, softWarnings }
}
