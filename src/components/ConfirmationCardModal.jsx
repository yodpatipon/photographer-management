import { useEffect, useState } from 'react'
import { Download, X, Loader2 } from 'lucide-react'
import { renderConfirmationCardJpeg } from '../lib/exportUtils'

export default function ConfirmationCardModal({
  booking,
  customer,
  installments,
  settings,
  onClose,
}) {
  const [dataUrl, setDataUrl] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!booking) return
    let mounted = true
    setLoading(true)
    renderConfirmationCardJpeg({
      booking,
      customer,
      installments,
      settings,
    })
      .then((url) => {
        if (mounted) {
          setDataUrl(url)
          setLoading(false)
        }
      })
      .catch(() => {
        if (mounted) setLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [booking, customer, installments, settings])

  if (!booking) return null

  const handleDownload = () => {
    if (!dataUrl) return
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = `confirm-${booking.booking_code || booking.id}.jpg`
    a.click()
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[92vh]">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              ใบยืนยันคิวงาน (JPEG 1080×1350 px)
            </h3>
            <p className="text-xs text-slate-500">
              พร้อมดาวน์โหลดส่งให้ลูกค้าทาง Line / Instagram
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 bg-slate-100 flex-1 overflow-y-auto flex items-center justify-center">
          {loading ? (
            <div className="py-16 flex flex-col items-center gap-2 text-slate-500 text-sm">
              <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
              <span>กำลังสร้างการ์ดยืนยันคิวงาน...</span>
            </div>
          ) : (
            <img
              src={dataUrl}
              alt="Booking Confirmation Card"
              className="max-h-[64vh] w-auto rounded-xl shadow-md border border-slate-200"
            />
          )}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 flex justify-end gap-2 bg-white">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
          >
            ปิด
          </button>
          <button
            type="button"
            disabled={!dataUrl}
            onClick={handleDownload}
            className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ดาวน์โหลด JPEG (1080×1350)</span>
          </button>
        </div>
      </div>
    </div>
  )
}
