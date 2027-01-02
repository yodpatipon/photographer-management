import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Check,
  Calendar as CalendarIcon,
  Clock,
  Send,
  Plus,
  AlertCircle,
} from 'lucide-react'
import {
  BOOKING_STATUSES,
  STATUS_MAP,
  THAI_DAYS_SHORT,
  THAI_MONTHS,
} from '../lib/constants'
import { generateAvailableDatesText } from '../lib/exportUtils'
import { formatBaht, formatThaiDate } from '../lib/finance'

function pad2(n) {
  return String(n).padStart(2, '0')
}

function toDateStr(d) {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
}

function timeToMinutes(t) {
  if (!t) return 8 * 60
  const [h, m] = t.slice(0, 5).split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export default function CalendarModule({
  bookings = [],
  customers = [],
  installments = [],
  onSelectBooking,
  onNewBookingAtDate,
}) {
  const [viewMode, setViewMode] = useState('month') // 'month' | 'week'
  const [cursorDate, setCursorDate] = useState(() => new Date())
  const [copiedText, setCopiedText] = useState('')
  const [showCopyModal, setShowCopyModal] = useState(false)

  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  )

  const year = cursorDate.getFullYear()
  const month = cursorDate.getMonth()

  // Month grid days (Sunday-Saturday, 35 or 42 cells)
  const monthCells = useMemo(() => {
    const firstDay = new Date(year, month, 1)
    const startOffset = firstDay.getDay()
    const daysInMonth = new Date(year, month + 1, 0).getDate()
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7
    const cells = []
    for (let i = 0; i < totalCells; i++) {
      const dt = new Date(year, month, 1 - startOffset + i)
      cells.push({
        date: dt,
        dateStr: toDateStr(dt),
        inMonth: dt.getMonth() === month,
        dayNum: dt.getDate(),
      })
    }
    return cells
  }, [year, month])

  // Week days (Sunday to Saturday containing cursorDate)
  const weekDays = useMemo(() => {
    const start = new Date(cursorDate)
    start.setDate(start.getDate() - start.getDay())
    const arr = []
    for (let i = 0; i < 7; i++) {
      const dt = new Date(start)
      dt.setDate(start.getDate() + i)
      arr.push({
        date: dt,
        dateStr: toDateStr(dt),
        dayName: THAI_DAYS_SHORT[i],
        dayNum: dt.getDate(),
        monthNum: dt.getMonth() + 1,
      })
    }
    return arr
  }, [cursorDate])

  const todayStr = toDateStr(new Date())

  // Pending / overdue deposits for the right-side panel
  const pendingDepositItems = useMemo(() => {
    const bookingMap = Object.fromEntries(bookings.map((b) => [b.id, b]))
    const items = []
    const seen = new Set()

    installments.forEach((inst) => {
      if (!inst.is_paid && inst.due_date && inst.due_date < todayStr) {
        const b = bookingMap[inst.booking_id]
        if (b) {
          items.push({
            id: `inst-${inst.id}`,
            booking: b,
            sub: `${inst.label || 'ค้างชำระ'} • ครบกำหนด ${formatThaiDate(inst.due_date, false)}`,
            amount: Number(inst.amount || 0),
            isOverdue: true,
          })
          seen.add(b.id)
        }
      }
    })

    bookings.forEach((b) => {
      if (b.status === 'waiting_deposit' && !seen.has(b.id)) {
        items.push({
          id: `wait-${b.id}`,
          booking: b,
          sub: `รอมัดจำ • ถ่าย ${formatThaiDate(b.start_date, false)}`,
          amount: null,
          isOverdue: Boolean(b.start_date && b.start_date < todayStr),
        })
      }
    })

    return items
  }, [bookings, installments, todayStr])

  // Upcoming / unshot jobs grouped by month & Buddhist year
  const upcomingGrouped = useMemo(() => {
    const unshot = bookings
      .filter((b) => b.status === 'waiting_deposit' || b.status === 'confirmed')
      .sort((a, b) => (a.start_date || '').localeCompare(b.start_date || ''))

    const groups = new Map()
    unshot.forEach((b) => {
      const [yStr, mStr] = (b.start_date || '').split('-')
      const y = Number(yStr)
      const m = Number(mStr) - 1
      const key = `${yStr}-${mStr}`
      const label =
        Number.isFinite(y) && Number.isFinite(m) && THAI_MONTHS[m]
          ? `${THAI_MONTHS[m]} ${y + 543}`
          : 'ไม่ระบุเดือน'
      if (!groups.has(key)) {
        groups.set(key, { key, label, items: [] })
      }
      groups.get(key).items.push(b)
    })
    return Array.from(groups.values())
  }, [bookings])

  const handlePrev = () => {
    const next = new Date(cursorDate)
    if (viewMode === 'month') {
      next.setMonth(next.getMonth() - 1)
    } else {
      next.setDate(next.getDate() - 7)
    }
    setCursorDate(next)
  }

  const handleNext = () => {
    const next = new Date(cursorDate)
    if (viewMode === 'month') {
      next.setMonth(next.getMonth() + 1)
    } else {
      next.setDate(next.getDate() + 7)
    }
    setCursorDate(next)
  }

  const handleToday = () => setCursorDate(new Date())

  const handleCopyAvailable = async () => {
    const text = generateAvailableDatesText(year, month, bookings)
    setCopiedText(text)
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      // Fallback handled by modal
    }
    setShowCopyModal(true)
  }

  const hours = Array.from({ length: 17 }, (_, i) => i + 6) // 06:00 .. 22:00

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row md:items-center md:justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1">
            <button
              type="button"
              onClick={handlePrev}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 transition cursor-pointer"
              aria-label="ก่อนหน้า"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleToday}
              className="px-3 py-1 rounded-lg hover:bg-white text-xs font-medium text-slate-700 transition cursor-pointer"
            >
              วันนี้
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="p-1.5 rounded-lg hover:bg-white text-slate-700 transition cursor-pointer"
              aria-label="ถัดไป"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
            {THAI_MONTHS[month]} {year + 543}
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={handleCopyAvailable}
            className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>คัดลอกวันว่าง</span>
          </button>

          <div className="flex items-center bg-slate-100 rounded-xl p-1 text-xs font-medium">
            <button
              type="button"
              onClick={() => setViewMode('month')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'month'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarIcon className="w-3.5 h-3.5" />
              <span>รายเดือน</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>รายสัปดาห์</span>
            </button>
          </div>
        </div>
      </div>

      {/* Status Legend */}
      <div className="flex flex-wrap items-center gap-2 text-[11px]">
        {BOOKING_STATUSES.map((s) => (
          <span
            key={s.key}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border ${s.bg} ${s.text} ${s.border}`}
          >
            <span className={`w-2 h-2 rounded-full ${s.dot}`} />
            {s.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
          <Send className="w-3 h-3" />
          ครบกำหนดส่งไฟล์ (Due)
        </span>
      </div>

      {/* Calendar + Upcoming Side List */}
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-4 items-start">
        <div className="min-w-0">
          {/* MONTH GRID VIEW */}
          {viewMode === 'month' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {THAI_DAYS_SHORT.map((d) => (
              <div
                key={d}
                className="py-2.5 text-center text-xs font-semibold text-slate-600"
              >
                {d}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 auto-rows-fr">
            {monthCells.map((cell) => {
              const dayBookings = bookings.filter(
                (b) => b.start_date <= cell.dateStr && b.end_date >= cell.dateStr
              )
              const dueBookings = bookings.filter(
                (b) => b.delivery_due_date === cell.dateStr
              )
              const isToday = cell.dateStr === todayStr

              return (
                <div
                  key={cell.dateStr}
                  onClick={() => onNewBookingAtDate(cell.dateStr)}
                  className={`min-h-[104px] sm:min-h-[124px] border-b border-r border-slate-100 p-1 sm:p-1.5 flex flex-col gap-1 transition hover:bg-slate-50/80 cursor-pointer ${
                    !cell.inMonth ? 'bg-slate-50/50 text-slate-400' : 'bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between px-0.5">
                    <span
                      className={`text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full ${
                        isToday
                          ? 'bg-amber-500 text-slate-950'
                          : cell.inMonth
                          ? 'text-slate-700'
                          : 'text-slate-400'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onNewBookingAtDate(cell.dateStr)
                      }}
                      className="opacity-0 hover:opacity-100 focus:opacity-100 p-0.5 rounded text-slate-400 hover:text-amber-600"
                      title="เพิ่มคิววันนี้"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Multi-day & Single-day Booking Bars */}
                  <div className="space-y-1 overflow-hidden">
                    {dayBookings.map((b) => {
                      const st = STATUS_MAP[b.status] || BOOKING_STATUSES[0]
                      const isStart = b.start_date === cell.dateStr
                      const isEnd = b.end_date === cell.dateStr
                      const isMulti = b.start_date !== b.end_date
                      const custName = customerMap[b.customer_id]?.name

                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectBooking(b)
                          }}
                          className={`w-full text-left px-1.5 py-0.5 text-[11px] font-medium truncate border transition cursor-pointer ${st.bg} ${st.text} ${st.border} ${
                            isMulti
                              ? `${isStart ? 'rounded-l-md' : 'rounded-l-none border-l-0 -ml-1.5 pl-2'} ${
                                  isEnd ? 'rounded-r-md' : 'rounded-r-none border-r-0 -mr-1.5 pr-2'
                                }`
                              : 'rounded-md'
                          }`}
                          title={`${b.title}${custName ? ` (${custName})` : ''}`}
                        >
                          {!b.is_all_day && b.start_time && isStart && (
                            <span className="font-semibold mr-1">
                              {b.start_time.slice(0, 5)}
                            </span>
                          )}
                          {isStart || cell.date.getDay() === 0
                            ? b.title
                            : `↳ ${b.title}`}
                        </button>
                      )
                    })}

                    {/* Delivery Due Date Badges */}
                    {dueBookings.map((b) => (
                      <button
                        key={`due-${b.id}`}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onSelectBooking(b)
                        }}
                        className="w-full text-left px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-semibold flex items-center gap-1 truncate cursor-pointer hover:bg-rose-100"
                        title={`ครบกำหนดส่งไฟล์: ${b.title}`}
                      >
                        <Send className="w-2.5 h-2.5 shrink-0" />
                        <span className="truncate">Due: {b.title}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* WEEK TIMELINE VIEW (06:00 - 22:00) */}
      {viewMode === 'week' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto shadow-xs">
          <div className="min-w-[760px]">
            {/* Day Headers */}
            <div className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-slate-200 bg-slate-50">
              <div className="p-2 text-[11px] font-medium text-slate-500 text-center">
                เวลา
              </div>
              {weekDays.map((wd) => {
                const isToday = wd.dateStr === todayStr
                return (
                  <div
                    key={wd.dateStr}
                    className={`p-2 text-center border-l border-slate-200 ${
                      isToday ? 'bg-amber-50' : ''
                    }`}
                  >
                    <p className="text-[11px] text-slate-500">{wd.dayName}</p>
                    <p
                      className={`text-sm font-bold inline-flex items-center justify-center w-7 h-7 rounded-full ${
                        isToday ? 'bg-amber-500 text-slate-950' : 'text-slate-800'
                      }`}
                    >
                      {wd.dayNum}
                    </p>
                  </div>
                )
              })}
            </div>

            {/* All-Day / Multi-Day Row */}
            <div className="grid grid-cols-[64px_repeat(7,1fr)] border-b border-slate-200 bg-slate-50/50">
              <div className="p-2 text-[10px] font-medium text-slate-500 flex items-center justify-center">
                เต็มวัน
              </div>
              {weekDays.map((wd) => {
                const allDayList = bookings.filter(
                  (b) =>
                    b.start_date <= wd.dateStr &&
                    b.end_date >= wd.dateStr &&
                    (b.is_all_day || b.start_date !== b.end_date)
                )
                return (
                  <div
                    key={`allday-${wd.dateStr}`}
                    className="p-1 border-l border-slate-200 space-y-1 min-h-[38px]"
                  >
                    {allDayList.map((b) => {
                      const st = STATUS_MAP[b.status] || BOOKING_STATUSES[0]
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onSelectBooking(b)}
                          className={`w-full text-left px-1.5 py-0.5 rounded text-[11px] font-medium truncate border ${st.bg} ${st.text} ${st.border} cursor-pointer`}
                        >
                          {b.title}
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>

            {/* Hourly Timeline 06:00 - 22:00 */}
            <div className="grid grid-cols-[64px_repeat(7,1fr)] relative">
              {/* Time Labels */}
              <div className="divide-y divide-slate-100">
                {hours.map((h) => (
                  <div
                    key={h}
                    className="h-12 px-2 text-[11px] text-slate-400 text-right pt-1 tabular-nums"
                  >
                    {pad2(h)}:00
                  </div>
                ))}
              </div>

              {/* Day Columns */}
              {weekDays.map((wd) => {
                const timedBookings = bookings.filter(
                  (b) =>
                    b.start_date === wd.dateStr &&
                    b.end_date === wd.dateStr &&
                    !b.is_all_day
                )

                return (
                  <div
                    key={`col-${wd.dateStr}`}
                    onClick={() => onNewBookingAtDate(wd.dateStr)}
                    className="relative border-l border-slate-200 divide-y divide-slate-100 cursor-pointer"
                  >
                    {hours.map((h) => (
                      <div key={h} className="h-12 hover:bg-slate-50/60" />
                    ))}

                    {timedBookings.map((b) => {
                      const st = STATUS_MAP[b.status] || BOOKING_STATUSES[0]
                      const startMin = Math.max(
                        6 * 60,
                        timeToMinutes(b.start_time || '08:00')
                      )
                      const endMin = Math.min(
                        23 * 60,
                        Math.max(startMin + 45, timeToMinutes(b.end_time || '12:00'))
                      )
                      const topPx = ((startMin - 6 * 60) / 60) * 48
                      const heightPx = ((endMin - startMin) / 60) * 48

                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onSelectBooking(b)
                          }}
                          style={{ top: `${topPx}px`, height: `${heightPx}px` }}
                          className={`absolute inset-x-1 rounded-lg p-1.5 text-left border shadow-xs overflow-hidden cursor-pointer ${st.bg} ${st.text} ${st.border}`}
                        >
                          <p className="text-[10px] font-bold tabular-nums leading-tight">
                            {(b.start_time || '').slice(0, 5)} -{' '}
                            {(b.end_time || '').slice(0, 5)}
                          </p>
                          <p className="text-[11px] font-semibold truncate">
                            {b.title}
                          </p>
                        </button>
                      )
                    })}
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}
        </div>

        {/* Right Side Panel: Pending Deposits (Top) + Upcoming Unshot Jobs (Below) */}
        <div className="space-y-4 xl:sticky xl:top-4">
          {pendingDepositItems.length > 0 && (
            <section className="bg-slate-950 text-white rounded-2xl border border-slate-800 p-4 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div>
                  <h3 className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4 text-amber-400" />
                    มัดจำค้างชำระ / เกินกำหนด
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    กดที่รายการเพื่อติดตามและบันทึกการโอน
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold tabular-nums">
                  {pendingDepositItems.length}
                </span>
              </div>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                {pendingDepositItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onSelectBooking(item.booking)}
                    className="w-full text-left p-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-slate-800 hover:border-amber-400/50 transition cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {item.isOverdue && (
                          <span className="inline-block mr-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-500/20 text-rose-300">
                            เกินกำหนด
                          </span>
                        )}
                        {item.booking.title}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {item.sub}
                      </p>
                    </div>
                    {item.amount !== null && (
                      <span className="text-xs font-bold text-amber-400 shrink-0 tabular-nums">
                        {formatBaht(item.amount)}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </section>
          )}

          <aside className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs space-y-3 max-h-[600px] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-500" />
                  งานที่ยังไม่ถ่าย / กำลังจะมาถึง
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  สถานะรอมัดจำ &amp; คอนเฟิร์มแล้ว แยกตามเดือน
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-bold tabular-nums">
                {upcomingGrouped.reduce((acc, g) => acc + g.items.length, 0)}
              </span>
            </div>

          {upcomingGrouped.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              ไม่มีคิวงานที่รอถ่ายในขณะนี้
            </div>
          ) : (
            <div className="space-y-4">
              {upcomingGrouped.map((group) => (
                <div key={group.key} className="space-y-1.5">
                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold text-slate-700">
                      {group.label}
                    </span>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {group.items.length} งาน
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    {group.items.map((b) => {
                      const st = STATUS_MAP[b.status] || BOOKING_STATUSES[0]
                      const custName = customerMap[b.customer_id]?.name
                      const dayNum = (b.start_date || '').split('-')[2]
                      const endDayNum = (b.end_date || '').split('-')[2]
                      const dateBadge =
                        b.end_date && b.end_date !== b.start_date
                          ? `${Number(dayNum)}-${Number(endDayNum)}`
                          : `${Number(dayNum)}`

                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onSelectBooking(b)}
                          className="w-full text-left p-2.5 rounded-xl border border-slate-200 hover:border-amber-300 hover:bg-amber-50/30 transition cursor-pointer flex items-start gap-2.5"
                        >
                          <div className="shrink-0 w-10 h-10 rounded-lg bg-slate-100 flex flex-col items-center justify-center text-slate-700">
                            <span className="text-[10px] leading-none text-slate-400">
                              วันที่
                            </span>
                            <span className="text-xs font-bold tabular-nums mt-0.5">
                              {dateBadge}
                            </span>
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <p className="text-xs font-semibold text-slate-900 truncate">
                                {b.title}
                              </p>
                              <span
                                className={`shrink-0 w-2 h-2 rounded-full ${st.dot}`}
                                title={st.label}
                              />
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {custName || 'ไม่ระบุลูกค้า'}
                              {!b.is_all_day && b.start_time
                                ? ` · ${b.start_time.slice(0, 5)}`
                                : ' · เต็มวัน'}
                            </p>
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
        </div>
      </div>

      {/* Copy Available Dates Modal */}
      {showCopyModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
                <Check className="w-5 h-5 text-emerald-600" />
                คัดลอกวันว่างเรียบร้อย
              </h3>
              <button
                type="button"
                onClick={() => setShowCopyModal(false)}
                className="text-slate-400 hover:text-slate-700 text-sm cursor-pointer"
              >
                ปิด
              </button>
            </div>
            <textarea
              readOnly
              rows={5}
              value={copiedText}
              className="w-full p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800 outline-none"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(copiedText)
                }}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
              >
                คัดลอกอีกครั้ง
              </button>
              <button
                type="button"
                onClick={() => setShowCopyModal(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-sm cursor-pointer"
              >
                ตกลง
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
