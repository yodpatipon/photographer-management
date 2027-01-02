import { useMemo, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Calendar,
  User,
  Briefcase,
  PackageCheck,
} from 'lucide-react'
import { BOOKING_STATUSES, THAI_MONTHS } from '../lib/constants'
import { calculateBookingTax, formatBaht, formatThaiDate } from '../lib/finance'

export default function KanbanModule({
  bookings = [],
  customers = [],
  installments = [],
  onSelectBooking,
  onStatusChange,
}) {
  const [draggedId, setDraggedId] = useState(null)
  const [dragOverStage, setDragOverStage] = useState(null)
  const [selectedYear, setSelectedYear] = useState('all')
  const [selectedMonth, setSelectedMonth] = useState('all')

  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  )

  const paidByBooking = useMemo(() => {
    const map = {}
    installments.forEach((i) => {
      if (i.is_paid) {
        map[i.booking_id] = (map[i.booking_id] || 0) + Number(i.amount || 0)
      }
    })
    return map
  }, [installments])

  const yearOptions = useMemo(() => {
    const years = new Set([new Date().getFullYear()])
    bookings.forEach((b) => {
      if (b.start_date) {
        const y = Number(b.start_date.slice(0, 4))
        if (Number.isFinite(y)) years.add(y)
      }
    })
    return Array.from(years).sort((a, b) => b - a)
  }, [bookings])

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (!b.start_date) return selectedYear === 'all' && selectedMonth === 'all'
      const [yStr, mStr] = b.start_date.split('-')
      if (selectedYear !== 'all' && Number(yStr) !== Number(selectedYear)) {
        return false
      }
      if (selectedMonth !== 'all' && Number(mStr) !== Number(selectedMonth)) {
        return false
      }
      return true
    })
  }, [bookings, selectedYear, selectedMonth])

  const handleDrop = (stageKey) => {
    if (draggedId) {
      onStatusChange(draggedId, stageKey)
    }
    setDraggedId(null)
    setDragOverStage(null)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-slate-900">
            กระดานติดตามงาน (Kanban 7 ขั้นตอน)
          </h1>
          <p className="text-xs text-slate-500">
            ลากวางการ์ดเพื่อเปลี่ยนสถานะ หรือกดปุ่มลูกศรซ้าย/ขวาบนการ์ด • คลิกการ์ดเพื่อจัดการทีมงานและอุปกรณ์
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 outline-none focus:border-amber-400"
          >
            <option value="all">ทุกปี ({bookings.length})</option>
            {yearOptions.map((y) => (
              <option key={y} value={String(y)}>
                ปี {y + 543} ({y})
              </option>
            ))}
          </select>

          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 outline-none focus:border-amber-400"
          >
            <option value="all">ทุกเดือน</option>
            {THAI_MONTHS.map((mName, idx) => (
              <option key={mName} value={String(idx + 1)}>
                {mName}
              </option>
            ))}
          </select>

          {(selectedYear !== 'all' || selectedMonth !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSelectedYear('all')
                setSelectedMonth('all')
              }}
              className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
            >
              ล้างตัวกรอง
            </button>
          )}
        </div>
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 items-start">
        {BOOKING_STATUSES.map((stage, stageIdx) => {
          const stageBookings = filteredBookings.filter((b) => b.status === stage.key)
          const isOver = dragOverStage === stage.key

          return (
            <div
              key={stage.key}
              onDragOver={(e) => {
                e.preventDefault()
                setDragOverStage(stage.key)
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stage.key)}
              className={`w-72 shrink-0 rounded-2xl border p-3 transition ${
                isOver
                  ? 'bg-amber-50/70 border-amber-400'
                  : 'bg-slate-100/80 border-slate-200'
              }`}
            >
              {/* Column Header */}
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${stage.dot}`} />
                  <h2 className="font-display font-semibold text-sm text-slate-800">
                    {stage.label}
                  </h2>
                </div>
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white text-slate-600 border border-slate-200 tabular-nums">
                  {stageBookings.length}
                </span>
              </div>

              {/* Cards */}
              <div className="space-y-2.5 min-h-[120px]">
                {stageBookings.length === 0 && (
                  <div className="border border-dashed border-slate-300 rounded-xl p-4 text-center text-xs text-slate-400">
                    ไม่มีคิวในขั้นตอนนี้
                  </div>
                )}

                {stageBookings.map((b) => {
                  const cust = customerMap[b.customer_id]
                  const tax = calculateBookingTax(b)
                  const paidSum = paidByBooking[b.id] || 0
                  const remaining = Math.max(0, tax.netReceivable - paidSum)

                  const gear = Array.isArray(b.gear_checklist)
                    ? b.gear_checklist
                    : []
                  const gearChecked = gear.filter((g) => g.checked).length
                  const gearPct =
                    gear.length > 0
                      ? Math.round((gearChecked / gear.length) * 100)
                      : 0

                  return (
                    <div
                      key={b.id}
                      draggable
                      onDragStart={() => setDraggedId(b.id)}
                      onDragEnd={() => {
                        setDraggedId(null)
                        setDragOverStage(null)
                      }}
                      onClick={() => onSelectBooking(b)}
                      className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs hover:shadow-md hover:border-amber-300 transition cursor-pointer space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                          {b.booking_code || b.job_type}
                        </span>
                        <span className="text-[10px] font-medium text-slate-400 flex items-center gap-1">
                          <Briefcase className="w-3 h-3" />
                          {b.job_type}
                        </span>
                      </div>

                      <h3 className="font-display font-semibold text-sm text-slate-900 leading-snug line-clamp-2">
                        {b.title}
                      </h3>

                      <div className="space-y-1 text-xs text-slate-600">
                        <div className="flex items-center gap-1.5 truncate">
                          <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{cust?.name || 'ไม่ระบุลูกค้า'}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span>{formatThaiDate(b.start_date)}</span>
                        </div>
                      </div>

                      {/* Remaining Balance */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
                        <span className="text-slate-500">ค้างชำระ</span>
                        <span
                          className={`font-bold tabular-nums ${
                            remaining > 0 ? 'text-amber-600' : 'text-emerald-600'
                          }`}
                        >
                          {remaining > 0 ? formatBaht(remaining) : 'ชำระครบแล้ว'}
                        </span>
                      </div>

                      {/* Gear Progress */}
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="flex items-center gap-1">
                            <PackageCheck className="w-3.5 h-3.5 text-slate-400" />
                            อุปกรณ์
                          </span>
                          <span className="tabular-nums font-medium">
                            {gearChecked}/{gear.length}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-500 rounded-full transition-all"
                            style={{ width: `${gearPct}%` }}
                          />
                        </div>
                      </div>

                      {/* Quick Prev / Next Status Buttons */}
                      <div
                        className="pt-1 flex items-center justify-between gap-2"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={stageIdx === 0}
                          onClick={() =>
                            onStatusChange(
                              b.id,
                              BOOKING_STATUSES[stageIdx - 1].key
                            )
                          }
                          className="flex-1 py-1 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-600 hover:bg-slate-50 disabled:opacity-30 flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          ย้อน
                        </button>
                        <button
                          type="button"
                          disabled={stageIdx === BOOKING_STATUSES.length - 1}
                          onClick={() =>
                            onStatusChange(
                              b.id,
                              BOOKING_STATUSES[stageIdx + 1].key
                            )
                          }
                          className="flex-1 py-1 rounded-lg border border-slate-200 text-[11px] font-medium text-slate-700 hover:bg-amber-50 hover:border-amber-300 disabled:opacity-30 flex items-center justify-center gap-1 cursor-pointer disabled:cursor-not-allowed"
                        >
                          ถัดไป
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
