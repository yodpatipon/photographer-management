/**
 * Format currency in Thai Baht: ฿#,##0.00
 */
export function formatBaht(amount) {
  const num = Number(amount) || 0
  return (
    '฿' +
    num.toLocaleString('th-TH', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })
  )
}

export function formatBahtShort(amount) {
  const num = Number(amount) || 0
  return (
    '฿' +
    num.toLocaleString('th-TH', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    })
  )
}

/**
 * Tax & Pricing calculation engine:
 * - vat_mode = 'none':    base = total_price, vat = 0, gross = total_price
 * - vat_mode = 'exclude': base = total_price, vat = total_price * 0.07, gross = total_price * 1.07
 * - vat_mode = 'include': base = total_price / 1.07, vat = total_price - base, gross = total_price
 * - has_wht_3 = true:     wht = base * 0.03 (calculated from pre-VAT base)
 * - netReceivable = gross - wht
 */
export function calculateBookingTax(booking) {
  const totalPrice = Number(booking?.total_price) || 0
  const vatMode = booking?.vat_mode || 'none'
  const hasWht3 = Boolean(booking?.has_wht_3)

  let base = totalPrice
  let vat = 0
  let gross = totalPrice

  if (vatMode === 'exclude') {
    base = totalPrice
    vat = round2(totalPrice * 0.07)
    gross = round2(base + vat)
  } else if (vatMode === 'include') {
    base = round2(totalPrice / 1.07)
    vat = round2(totalPrice - base)
    gross = round2(totalPrice)
  } else {
    base = round2(totalPrice)
    vat = 0
    gross = round2(totalPrice)
  }

  const wht = hasWht3 ? round2(base * 0.03) : 0
  const netReceivable = round2(gross - wht)

  return {
    base,
    vat,
    gross,
    wht,
    netReceivable,
  }
}

export function round2(val) {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100
}

/**
 * Convert a gross cash payment back to pre-VAT revenue (excluding VAT)
 * proportional to the booking's vat_mode.
 */
export function getPreVatAmount(paidAmount, vatMode) {
  const amt = Number(paidAmount) || 0
  if (vatMode === 'exclude' || vatMode === 'include') {
    return round2(amt / 1.07)
  }
  return round2(amt)
}

/**
 * Format YYYY-MM-DD to Thai short date e.g. 27 ธ.ค. 2569
 */
export function formatThaiDate(dateStr, includeYear = true) {
  if (!dateStr) return '-'
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return dateStr
  const months = [
    'ม.ค.',
    'ก.พ.',
    'มี.ค.',
    'เม.ย.',
    'พ.ค.',
    'มิ.ย.',
    'ก.ค.',
    'ส.ค.',
    'ก.ย.',
    'ต.ค.',
    'พ.ย.',
    'ธ.ค.',
  ]
  if (!includeYear) return `${d} ${months[m - 1]}`
  return `${d} ${months[m - 1]} ${y + 543}`
}

export function addDays(dateStr, days) {
  if (!dateStr) return ''
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  dt.setUTCDate(dt.getUTCDate() + days)
  return dt.toISOString().slice(0, 10)
}
