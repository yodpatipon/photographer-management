import { useMemo, useState } from 'react'
import {
  CalendarClock,
  Send,
  AlertCircle,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import { formatBaht, formatThaiDate } from '../lib/finance'

function toDateStr(d) {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export default function UrgentAlertsBanner({
  bookings = [],
  installments = [],
  onSelectBooking,
  hideDeposit = false,
}) {
  const [expandedKey, setExpandedKey] = useState(null) // 'upcoming' | 'due' | 'deposit' | null

  const { upcomingJobs, overdueDeliveryJobs, overdueDepositItems } =
    useMemo(() => {
      const now = new Date()
      const todayStr = toDateStr(now)

      const tomorrow = new Date(now)
      tomorrow.setDate(tomorrow.getDate() + 1)
      const tomorrowStr = toDateStr(tomorrow)

      const in7Days = new Date(now)
      in7Days.setDate(in7Days.getDate() + 7)
      const in7DaysStr = toDateStr(in7Days)

      const in3Days = new Date(now)
      in3Days.setDate(in3Days.getDate() + 3)
      const in3DaysStr = toDateStr(in3Days)

      const bookingMap = Object.fromEntries(bookings.map((b) => [b.id, b]))

      // 1. งานวันนี้ / พรุ่งนี้ / ภายใน 7 วัน
      const upcoming = bookings
        .filter(
          (b) =>
            b.start_date &&
            b.end_date >= todayStr &&
            b.start_date <= in7DaysStr
        )
        .sort((a, b) => a.start_date.localeCompare(b.start_date))
        .map((b) => {
          let tag = 'สัปดาห์นี้'
          if (b.start_date <= todayStr && b.end_date >= todayStr) {
            tag = 'วันนี้'
          } else if (b.start_date === tomorrowStr) {
            tag = 'พรุ่งนี้'
          }
          return { booking: b, tag }
        })

      // 2. งานเลยกำหนดส่งไฟล์ / ใกล้ถึงกำหนด (ภายใน 3 วัน)
      const due = bookings
        .filter(
          (b) =>
            b.status !== 'delivered' &&
            b.delivery_due_date &&
            b.delivery_due_date <= in3DaysStr
        )
        .sort((a, b) => a.delivery_due_date.localeCompare(b.delivery_due_date))
        .map((b) => ({
          booking: b,
          isOverdue: b.delivery_due_date < todayStr,
        }))

      // 3. มัดจำ / งวดค้างชำระเกินกำหนด
      const overdueInst = []
      const seenBookingIds = new Set()

      installments.forEach((inst) => {
        if (!inst.is_paid && inst.due_date && inst.due_date < todayStr) {
          const b = bookingMap[inst.booking_id]
          if (b) {
            overdueInst.push({
              id: `inst-${inst.id}`,
              booking: b,
              label: `${inst.label || 'ค้างชำระ'} • ครบกำหนด ${formatThaiDate(
                inst.due_date,
                false
              )}`,
              amount: Number(inst.amount || 0),
              isOverdue: true,
            })
            seenBookingIds.add(b.id)
          }
        }
      })

      // Include waiting_deposit bookings that have no overdue installment row yet
      bookings.forEach((b) => {
        if (b.status === 'waiting_deposit' && !seenBookingIds.has(b.id)) {
          overdueInst.push({
            id: `wait-${b.id}`,
            booking: b,
            label: `รอมัดจำ • วันถ่าย ${formatThaiDate(b.start_date, false)}`,
            amount: null,
            isOverdue: Boolean(b.start_date && b.start_date < todayStr),
          })
        }
      })

      return {
        upcomingJobs: upcoming,
        overdueDeliveryJobs: due,
        overdueDepositItems: overdueInst,
      }
    }, [bookings, installments])

  const showDeposits = !hideDeposit && overdueDepositItems.length > 0

  if (
    upcomingJobs.length === 0 &&
    overdueDeliveryJobs.length === 0 &&
    !showDeposits
  ) {
    return null
  }

  const toggle = (key) => {
    setExpandedKey((prev) => (prev === key ? null : key))
  }

  return (
    <div className="no-print mb-5 space-y-2.5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {/* Card 1: Upcoming (Today / Tomorrow / Next 7 days) */}
        {upcomingJobs.length > 0 && (
          <button
            type="button"
            onClick={() => toggle('upcoming')}
            className={`text-left bg-amber-50 border rounded-2xl p-3.5 flex items-start justify-between gap-2.5 cursor-pointer transition ${
              expandedKey === 'upcoming'
                ? 'border-amber-400 ring-2 ring-amber-200'
                : 'border-amber-200 hover:bg-amber-100/70'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="p-2 rounded-xl bg-amber-500 text-slate-950 shrink-0">
                <CalendarClock className="w-4 h-4" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-bold text-amber-900">
                  งานพรุ่งนี้ / สัปดาห์นี้ ({upcomingJobs.length} งาน)
                </p>
                <p className="text-amber-800 truncate mt-0.5">
                  [{upcomingJobs[0].tag}] {upcomingJobs[0].booking.title}
                </p>
              </div>
            </div>
            {expandedKey === 'upcoming' ? (
              <ChevronUp className="w-4 h-4 text-amber-700 shrink-0 mt-1" />
            ) : (
              <ChevronDown className="w-4 h-4 text-amber-700 shrink-0 mt-1" />
            )}
          </button>
        )}

        {/* Card 2: Overdue / Due Soon File Delivery */}
        {overdueDeliveryJobs.length > 0 && (
          <button
            type="button"
            onClick={() => toggle('due')}
            className={`text-left bg-rose-50 border rounded-2xl p-3.5 flex items-start justify-between gap-2.5 cursor-pointer transition ${
              expandedKey === 'due'
                ? 'border-rose-400 ring-2 ring-rose-200'
                : 'border-rose-200 hover:bg-rose-100/70'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="p-2 rounded-xl bg-rose-600 text-white shrink-0">
                <Send className="w-4 h-4" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-bold text-rose-900">
                  เลยกำหนด / ใกล้ส่งไฟล์ ({overdueDeliveryJobs.length} งาน)
                </p>
                <p className="text-rose-800 truncate mt-0.5">
                  {overdueDeliveryJobs[0].isOverdue ? '[เลยกำหนด] ' : ''}
                  {overdueDeliveryJobs[0].booking.title}
                </p>
              </div>
            </div>
            {expandedKey === 'due' ? (
              <ChevronUp className="w-4 h-4 text-rose-700 shrink-0 mt-1" />
            ) : (
              <ChevronDown className="w-4 h-4 text-rose-700 shrink-0 mt-1" />
            )}
          </button>
        )}

        {/* Card 3: Overdue / Waiting Deposits */}
        {showDeposits && (
          <button
            type="button"
            onClick={() => toggle('deposit')}
            className={`text-left bg-slate-900 text-white border rounded-2xl p-3.5 flex items-start justify-between gap-2.5 cursor-pointer transition ${
              expandedKey === 'deposit'
                ? 'border-amber-400 ring-2 ring-amber-300/40'
                : 'border-slate-800 hover:bg-slate-800'
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <div className="p-2 rounded-xl bg-white/10 text-amber-400 shrink-0">
                <AlertCircle className="w-4 h-4" />
              </div>
              <div className="min-w-0 text-xs">
                <p className="font-bold text-white">
                  มัดจำค้างชำระ / เกินกำหนด ({overdueDepositItems.length})
                </p>
                <p className="text-slate-300 truncate mt-0.5">
                  {overdueDepositItems[0].booking.title}
                </p>
              </div>
            </div>
            {expandedKey === 'deposit' ? (
              <ChevronUp className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
            ) : (
              <ChevronDown className="w-4 h-4 text-amber-400 shrink-0 mt-1" />
            )}
          </button>
        )}
      </div>

      {/* Expanded Details List */}
      {expandedKey === 'upcoming' && upcomingJobs.length > 0 && (
        <div className="bg-white border border-amber-200 rounded-2xl p-3 shadow-xs divide-y divide-slate-100">
          {upcomingJobs.map(({ booking: b, tag }) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBooking(b)}
              className="w-full py-2 px-2 flex items-center justify-between gap-3 text-left hover:bg-amber-50/50 rounded-xl cursor-pointer"
            >
              <div className="min-w-0">
                <span className="inline-block mr-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                  {tag}
                </span>
                <span className="text-xs font-semibold text-slate-900">
                  {b.title}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                {formatThaiDate(b.start_date, false)}
                {!b.is_all_day && b.start_time
                  ? ` · ${b.start_time.slice(0, 5)}`
                  : ''}
              </span>
            </button>
          ))}
        </div>
      )}

      {expandedKey === 'due' && overdueDeliveryJobs.length > 0 && (
        <div className="bg-white border border-rose-200 rounded-2xl p-3 shadow-xs divide-y divide-slate-100">
          {overdueDeliveryJobs.map(({ booking: b, isOverdue }) => (
            <button
              key={b.id}
              type="button"
              onClick={() => onSelectBooking(b)}
              className="w-full py-2 px-2 flex items-center justify-between gap-3 text-left hover:bg-rose-50/50 rounded-xl cursor-pointer"
            >
              <div className="min-w-0">
                <span
                  className={`inline-block mr-2 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    isOverdue
                      ? 'bg-rose-100 text-rose-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {isOverdue ? 'เลยกำหนด' : 'ใกล้ถึงกำหนด'}
                </span>
                <span className="text-xs font-semibold text-slate-900">
                  {b.title}
                </span>
              </div>
              <span className="text-[11px] text-rose-700 font-medium shrink-0 tabular-nums">
                Due: {formatThaiDate(b.delivery_due_date, false)}
              </span>
            </button>
          ))}
        </div>
      )}

      {expandedKey === 'deposit' && overdueDepositItems.length > 0 && (
        <div className="bg-white border border-slate-300 rounded-2xl p-3 shadow-xs divide-y divide-slate-100">
          {overdueDepositItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectBooking(item.booking)}
              className="w-full py-2 px-2 flex items-center justify-between gap-3 text-left hover:bg-slate-50 rounded-xl cursor-pointer"
            >
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {item.isOverdue && (
                    <span className="inline-block mr-2 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                      เกินกำหนด
                    </span>
                  )}
                  {item.booking.title}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {item.label}
                </p>
              </div>
              {item.amount !== null && (
                <span className="text-xs font-bold text-amber-700 shrink-0 tabular-nums">
                  {formatBaht(item.amount)}
                </span>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
