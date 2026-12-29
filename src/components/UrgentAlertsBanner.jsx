import { useMemo } from 'react'
import { CalendarClock, Send, AlertCircle } from 'lucide-react'
import { formatThaiDate } from '../lib/finance'

export default function UrgentAlertsBanner({ bookings = [], onSelectBooking }) {
  const { todayJobs, dueSoonJobs, waitingDepositCount } = useMemo(() => {
    const now = new Date()
    const todayStr = now.toISOString().slice(0, 10)
    const in3Days = new Date(now)
    in3Days.setDate(in3Days.getDate() + 3)
    const in3DaysStr = in3Days.toISOString().slice(0, 10)

    const today = bookings.filter(
      (b) => b.start_date <= todayStr && b.end_date >= todayStr
    )

    const dueSoon = bookings.filter(
      (b) =>
        b.status !== 'delivered' &&
        b.delivery_due_date &&
        b.delivery_due_date <= in3DaysStr
    )

    const waitingDeposit = bookings.filter(
      (b) => b.status === 'waiting_deposit'
    ).length

    return {
      todayJobs: today,
      dueSoonJobs: dueSoon,
      waitingDepositCount: waitingDeposit,
    }
  }, [bookings])

  if (
    todayJobs.length === 0 &&
    dueSoonJobs.length === 0 &&
    waitingDepositCount === 0
  ) {
    return null
  }

  return (
    <div className="no-print mb-5 grid grid-cols-1 md:grid-cols-3 gap-3">
      {todayJobs.length > 0 && (
        <div
          onClick={() => onSelectBooking(todayJobs[0])}
          className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-3 cursor-pointer hover:bg-amber-100/70 transition"
        >
          <div className="p-2 rounded-xl bg-amber-500 text-slate-950 shrink-0">
            <CalendarClock className="w-4 h-4" />
          </div>
          <div className="min-w-0 text-xs">
            <p className="font-bold text-amber-900">
              คิวถ่ายวันนี้ ({todayJobs.length} งาน)
            </p>
            <p className="text-amber-800 truncate mt-0.5">
              {todayJobs[0].title}
            </p>
          </div>
        </div>
      )}

      {dueSoonJobs.length > 0 && (
        <div
          onClick={() => onSelectBooking(dueSoonJobs[0])}
          className="bg-rose-50 border border-rose-200 rounded-2xl p-3.5 flex items-start gap-3 cursor-pointer hover:bg-rose-100/70 transition"
        >
          <div className="p-2 rounded-xl bg-rose-600 text-white shrink-0">
            <Send className="w-4 h-4" />
          </div>
          <div className="min-w-0 text-xs">
            <p className="font-bold text-rose-900">
              ใกล้ถึง/เลยกำหนดส่งไฟล์ ({dueSoonJobs.length} งาน)
            </p>
            <p className="text-rose-800 truncate mt-0.5">
              {dueSoonJobs[0].title} (Due:{' '}
              {formatThaiDate(dueSoonJobs[0].delivery_due_date, false)})
            </p>
          </div>
        </div>
      )}

      {waitingDepositCount > 0 && (
        <div className="bg-slate-900 text-white rounded-2xl p-3.5 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-white/10 text-amber-400 shrink-0">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div className="min-w-0 text-xs">
            <p className="font-bold text-white">
              คิวรอมัดจำ ({waitingDepositCount} งาน)
            </p>
            <p className="text-slate-300 truncate mt-0.5">
              ติดตามลูกค้าเพื่อคอนเฟิร์มวันถ่ายทำ
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
