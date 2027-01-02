import { THAI_MONTHS } from './constants'
import {
  calculateBookingTax,
  formatThaiDate,
  getPreVatAmount,
  round2,
} from './finance'

/**
 * Compute free dates in a given month (monthIndex: 0..11) and format a Thai message.
 */
export function generateAvailableDatesText(year, monthIndex, bookings = []) {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  const monthStr = String(monthIndex + 1).padStart(2, '0')
  const busyDays = new Set()

  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = `${year}-${monthStr}-${String(d).padStart(2, '0')}`
    const hasBooking = bookings.some(
      (b) => b.start_date <= dayStr && b.end_date >= dayStr
    )
    if (hasBooking) busyDays.add(d)
  }

  const freeDays = []
  for (let d = 1; d <= daysInMonth; d++) {
    if (!busyDays.has(d)) freeDays.push(d)
  }

  const thaiYear = year + 543
  const monthLabel = `${THAI_MONTHS[monthIndex]} ${thaiYear}`

  if (freeDays.length === 0) {
    return `📅 คิวงานเดือน ${monthLabel}: เต็มทุกวันแล้วครับ ขอบคุณทุกท่านที่ไว้วางใจครับ`
  }

  // Group consecutive days: e.g. [2, 5, 8, 9, 10] -> ["2", "5", "8-10"]
  const ranges = []
  let start = freeDays[0]
  let end = freeDays[0]

  for (let i = 1; i < freeDays.length; i++) {
    if (freeDays[i] === end + 1) {
      end = freeDays[i]
    } else {
      ranges.push(start === end ? `${start}` : `${start}-${end}`)
      start = freeDays[i]
      end = freeDays[i]
    }
  }
  ranges.push(start === end ? `${start}` : `${start}-${end}`)

  return `📅 คิวว่างเดือน ${monthLabel}:\nวันที่ ${ranges.join(', ')}\n\n✨ ทักสอบถามรายละเอียดและจองคิวได้เลยครับ`
}

/**
 * Download a JSON backup containing all 5 tables
 */
export function downloadJsonBackup(payload) {
  const data = {
    exported_at: new Date().toISOString(),
    version: '1.0',
    ...payload,
  }
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: 'application/json;charset=utf-8',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `photo-booking-backup-${new Date().toISOString().slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Export Accounting CSV with UTF-8 BOM (\uFEFF) for Excel Thai support
 */
export function downloadAccountingCsv({
  bookings = [],
  customers = [],
  installments = [],
  expenses = [],
}) {
  const customerMap = Object.fromEntries(customers.map((c) => [c.id, c]))
  const escapeCsv = (val) => {
    const str = String(val ?? '')
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const headers = [
    'รหัสคิว',
    'ชื่องาน',
    'ประเภทงาน',
    'ชื่อลูกค้า',
    'วันเริ่มงาน',
    'วันจบงาน',
    'สถานะ',
    'ฐานภาษีก่อน VAT',
    'โหมด VAT',
    'VAT 7%',
    'ยอดเรียกเก็บรวม',
    'หัก ณ ที่จ่าย 3%',
    'ยอดรับแล้ว (Cash Basis)',
    'ยอดค้างรับสุทธิ',
    'ต้นทุนรวม',
    'กำไรเบื้องต้น',
  ]

  const rows = bookings.map((b) => {
    const cust = customerMap[b.customer_id]
    const tax = calculateBookingTax(b)
    const bInst = installments.filter((i) => i.booking_id === b.id && i.is_paid)
    const paidSum = bInst.reduce((s, i) => s + Number(i.amount || 0), 0)
    const bExp = expenses.filter((e) => e.booking_id === b.id)
    const expSum = bExp.reduce((s, e) => s + Number(e.amount || 0), 0)
    const remaining = Math.max(0, tax.netReceivable - paidSum)
    const profit = tax.base - expSum

    return [
      b.booking_code,
      b.title,
      b.job_type,
      cust?.name || '-',
      b.start_date,
      b.end_date,
      b.status,
      tax.base.toFixed(2),
      b.vat_mode,
      tax.vat.toFixed(2),
      tax.gross.toFixed(2),
      tax.wht.toFixed(2),
      paidSum.toFixed(2),
      remaining.toFixed(2),
      expSum.toFixed(2),
      profit.toFixed(2),
    ].map(escapeCsv)
  })

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `photo-booking-accounting-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * Export Annual Personal Income Tax Filing CSV (Cash Basis) with UTF-8 BOM (\uFEFF)
 * Contains booking name, paid amount, and payment date for each received transfer in the year.
 */
export function downloadAnnualTaxCsv({
  year,
  bookings = [],
  customers = [],
  installments = [],
}) {
  const bookingMap = Object.fromEntries(bookings.map((b) => [b.id, b]))
  const customerMap = Object.fromEntries(customers.map((c) => [c.id, c]))

  const escapeCsv = (val) => {
    const str = String(val ?? '')
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const paidInYear = installments
    .filter((i) => i.is_paid && i.paid_date && i.paid_date.startsWith(`${year}-`))
    .sort((a, b) => a.paid_date.localeCompare(b.paid_date))

  const headers = [
    'ลำดับ',
    'วันที่โอนเงิน',
    'วันที่โอน (ไทย)',
    'เดือนภาษี',
    'รหัสคิว',
    'ชื่องาน',
    'ประเภทงาน',
    'ชื่อลูกค้า',
    'รายการงวดชำระ',
    'ช่องทางรับเงิน',
    'ยอดเงินที่โอน (บาท)',
    'รายได้สุทธิไม่รวม VAT (บาท)',
    'งานนี้มีหัก ณ ที่จ่าย 3%',
    'สถานะใบ 50 ทวิ',
    'หมายเหตุ',
  ]

  let totalGross = 0
  let totalPreVat = 0

  const rows = paidInYear.map((inst, idx) => {
    const b = bookingMap[inst.booking_id]
    const cust = customerMap[b?.customer_id]
    const gross = round2(Number(inst.amount || 0))
    const preVat = round2(getPreVatAmount(inst.amount, b?.vat_mode || 'none'))
    totalGross = round2(totalGross + gross)
    totalPreVat = round2(totalPreVat + preVat)

    const monthIdx = Number(inst.paid_date.slice(5, 7)) - 1
    const monthLabel = THAI_MONTHS[monthIdx] || '-'

    return [
      idx + 1,
      inst.paid_date,
      formatThaiDate(inst.paid_date),
      monthLabel,
      b?.booking_code || '-',
      b?.title || 'ไม่ระบุชื่องาน',
      b?.job_type || '-',
      cust?.name || '-',
      inst.label || '-',
      inst.payment_method || '-',
      gross.toFixed(2),
      preVat.toFixed(2),
      b?.has_wht_3 ? 'ใช่ (3%)' : 'ไม่ใช่',
      b?.has_wht_3
        ? inst.wht_50tawi_received
          ? 'ได้รับแล้ว'
          : 'รอเอกสาร'
        : '-',
      inst.note || '',
    ].map(escapeCsv)
  })

  const summaryRow = [
    '',
    '',
    '',
    '',
    '',
    `รวมทั้งปีภาษี พ.ศ. ${year + 543} (${paidInYear.length} รายการโอน)`,
    '',
    '',
    '',
    '',
    totalGross.toFixed(2),
    totalPreVat.toFixed(2),
    '',
    '',
    '',
  ].map(escapeCsv)

  const csvContent =
    '\uFEFF' +
    [
      headers.map(escapeCsv).join(','),
      ...rows.map((r) => r.join(',')),
      summaryRow.join(','),
    ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `tax-income-${year + 543}-${year}.csv`
  a.click()
  URL.revokeObjectURL(url)

  return paidInYear.length
}

/**
 * Render Booking Confirmation Card (1080 x 1350 px JPEG)
 * Awaits document.fonts.ready before drawing so Thai fonts render accurately.
 */
export async function renderConfirmationCardJpeg({
  booking,
  customer,
  installments = [],
  settings,
}) {
  await document.fonts.ready

  const W = 1080
  const H = 1350
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')

  // Background
  ctx.fillStyle = '#0F172A'
  ctx.fillRect(0, 0, W, H)

  // Subtle decorative warm gradient top bar
  const grad = ctx.createLinearGradient(0, 0, W, 260)
  grad.addColorStop(0, '#1E293B')
  grad.addColorStop(1, '#0F172A')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, W, 260)

  // Gold accent line at top
  ctx.fillStyle = '#F59E0B'
  ctx.fillRect(0, 0, W, 10)

  // Studio Name & Header
  const studioName = settings?.studio_name || 'PHOTOGRAPHY STUDIO'
  ctx.fillStyle = '#F59E0B'
  ctx.font = '600 28px "Prompt", "Noto Sans Thai", sans-serif'
  ctx.fillText('BOOKING CONFIRMATION', 72, 92)

  ctx.fillStyle = '#FFFFFF'
  ctx.font = '700 44px "Prompt", "Noto Sans Thai", sans-serif'
  ctx.fillText(studioName, 72, 150)

  const contactParts = [
    settings?.phone ? `โทร ${settings.phone}` : '',
    settings?.line_id ? `Line: ${settings.line_id}` : '',
    settings?.ig_handle ? `IG: ${settings.ig_handle}` : '',
  ].filter(Boolean)
  if (contactParts.length > 0) {
    ctx.fillStyle = '#94A3B8'
    ctx.font = '400 24px "Noto Sans Thai", sans-serif'
    ctx.fillText(contactParts.join('  •  '), 72, 196)
  }

  // Booking Code Badge on right
  const codeText = booking.booking_code || 'BK-PRO'
  ctx.fillStyle = 'rgba(245, 158, 11, 0.16)'
  roundRect(ctx, W - 310, 72, 238, 64, 16)
  ctx.fill()
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.5)'
  ctx.lineWidth = 2
  roundRect(ctx, W - 310, 72, 238, 64, 16)
  ctx.stroke()

  ctx.fillStyle = '#FBBF24'
  ctx.font = '700 26px "Prompt", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(codeText, W - 191, 113)
  ctx.textAlign = 'left'

  // Main White Card Body
  ctx.fillStyle = '#FFFFFF'
  roundRect(ctx, 56, 240, W - 112, H - 300, 28)
  ctx.fill()

  let y = 320
  const left = 104
  const right = W - 104

  // Job Type Pill
  ctx.fillStyle = '#FEF3C7'
  roundRect(ctx, left, y - 34, 180, 42, 21)
  ctx.fill()
  ctx.fillStyle = '#B45309'
  ctx.font = '600 22px "Prompt", "Noto Sans Thai", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText(booking.job_type || 'Photography', left + 90, y - 5)
  ctx.textAlign = 'left'

  y += 58
  ctx.fillStyle = '#0F172A'
  ctx.font = '700 42px "Prompt", "Noto Sans Thai", sans-serif'
  y = wrapText(ctx, booking.title || 'ชื่องานถ่ายภาพ', left, y, right - left, 54)

  y += 28
  drawDivider(ctx, left, y, right)
  y += 48

  // Customer & Schedule Info
  const dateText =
    booking.start_date === booking.end_date
      ? formatThaiDate(booking.start_date)
      : `${formatThaiDate(booking.start_date)} - ${formatThaiDate(booking.end_date)}`
  const timeText = booking.is_all_day
    ? 'เต็มวัน (All-day)'
    : `${(booking.start_time || '08:00').slice(0, 5)} - ${(booking.end_time || '17:00').slice(0, 5)} น.`

  y = drawInfoRow(ctx, 'ลูกค้า', customer?.name || '-', left, y)
  y = drawInfoRow(ctx, 'วันที่ถ่ายทำ', dateText, left, y)
  y = drawInfoRow(ctx, 'ช่วงเวลา', timeText, left, y)
  y = drawInfoRow(ctx, 'สถานที่', booking.location_name || 'รอระบุสถานที่', left, y)

  y += 12
  drawDivider(ctx, left, y, right)
  y += 44

  // Financial Summary Box
  const tax = calculateBookingTax(booking)
  const paidSum = installments
    .filter((i) => i.booking_id === booking.id && i.is_paid)
    .reduce((s, i) => s + Number(i.amount || 0), 0)
  const remaining = Math.max(0, tax.netReceivable - paidSum)

  ctx.fillStyle = '#F8FAFC'
  roundRect(ctx, left, y, right - left, 220, 20)
  ctx.fill()
  ctx.strokeStyle = '#E2E8F0'
  ctx.lineWidth = 2
  roundRect(ctx, left, y, right - left, 220, 20)
  ctx.stroke()

  ctx.fillStyle = '#475569'
  ctx.font = '500 25px "Noto Sans Thai", sans-serif'
  ctx.fillText('ยอดสุทธิทั้งหมด', left + 32, y + 54)
  ctx.textAlign = 'right'
  ctx.fillStyle = '#0F172A'
  ctx.font = '700 28px "Prompt", "Noto Sans Thai", sans-serif'
  ctx.fillText(formatBaht(tax.netReceivable), right - 32, y + 54)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#059669'
  ctx.font = '500 25px "Noto Sans Thai", sans-serif'
  ctx.fillText('ชำระแล้ว / มัดจำ', left + 32, y + 112)
  ctx.textAlign = 'right'
  ctx.font = '700 28px "Prompt", "Noto Sans Thai", sans-serif'
  ctx.fillText(formatBaht(paidSum), right - 32, y + 112)

  ctx.textAlign = 'left'
  ctx.fillStyle = '#D97706'
  ctx.font = '600 28px "Prompt", "Noto Sans Thai", sans-serif'
  ctx.fillText('ยอดคงเหลือชำระ', left + 32, y + 178)
  ctx.textAlign = 'right'
  ctx.font = '700 34px "Prompt", "Noto Sans Thai", sans-serif'
  ctx.fillText(formatBaht(remaining), right - 32, y + 178)
  ctx.textAlign = 'left'

  y += 268

  // Bank Account Info
  if (settings?.bank_name || settings?.bank_account_no) {
    ctx.fillStyle = '#FFFBEB'
    roundRect(ctx, left, y, right - left, 130, 18)
    ctx.fill()
    ctx.strokeStyle = '#FDE68A'
    roundRect(ctx, left, y, right - left, 130, 18)
    ctx.stroke()

    ctx.fillStyle = '#B45309'
    ctx.font = '600 23px "Prompt", "Noto Sans Thai", sans-serif'
    ctx.fillText('ข้อมูลบัญชีสำหรับโอนชำระ', left + 28, y + 42)

    ctx.fillStyle = '#0F172A'
    ctx.font = '700 26px "Noto Sans Thai", sans-serif'
    ctx.fillText(
      `${settings.bank_name || ''}  ${settings.bank_account_no || ''}`,
      left + 28,
      y + 82
    )
    if (settings.bank_account_name) {
      ctx.fillStyle = '#475569'
      ctx.font = '400 22px "Noto Sans Thai", sans-serif'
      ctx.fillText(`ชื่อบัญชี: ${settings.bank_account_name}`, left + 28, y + 114)
    }
  }

  // Footer
  ctx.fillStyle = '#94A3B8'
  ctx.font = '400 20px "Noto Sans Thai", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('ขอบคุณที่ไว้วางใจให้เราดูแลความทรงจำของคุณ', W / 2, H - 22)
  ctx.textAlign = 'left'

  return canvas.toDataURL('image/jpeg', 0.94)
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawDivider(ctx, x1, y, x2) {
  ctx.strokeStyle = '#E2E8F0'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x1, y)
  ctx.lineTo(x2, y)
  ctx.stroke()
}

function drawInfoRow(ctx, label, value, x, y) {
  ctx.fillStyle = '#64748B'
  ctx.font = '500 24px "Noto Sans Thai", sans-serif'
  ctx.fillText(label, x, y)

  ctx.fillStyle = '#0F172A'
  ctx.font = '600 26px "Noto Sans Thai", sans-serif'
  ctx.fillText(String(value).slice(0, 42), x + 190, y)
  return y + 48
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const chars = [...String(text)]
  let line = ''
  let curY = y
  for (let i = 0; i < chars.length; i++) {
    const testLine = line + chars[i]
    if (ctx.measureText(testLine).width > maxWidth && line.length > 0) {
      ctx.fillText(line, x, curY)
      line = chars[i]
      curY += lineHeight
    } else {
      line = testLine
    }
  }
  if (line) ctx.fillText(line, x, curY)
  return curY + 12
}
