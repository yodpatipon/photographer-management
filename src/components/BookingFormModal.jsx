import { useEffect, useMemo, useState } from 'react'
import {
  X,
  AlertTriangle,
  AlertOctagon,
  Plus,
  Trash2,
  ArrowUpDown,
  PackagePlus,
  CalendarPlus,
  Image as ImageIcon,
  FileText,
  Save,
  CheckSquare,
  Square,
  ExternalLink,
} from 'lucide-react'
import {
  BOOKING_STATUSES,
  DEFAULT_SERVICE_PACKAGES,
  DEFAULT_STUDIO_GEAR,
  EXPENSE_CATEGORIES,
  JOB_TYPES,
} from '../lib/constants'
import { checkBookingConflicts } from '../lib/conflict'
import { addDays, calculateBookingTax, formatBaht } from '../lib/finance'

export default function BookingFormModal({
  isOpen,
  onClose,
  booking,
  defaultDate,
  defaultCustomerId,
  existingBookings = [],
  customers = [],
  bookingInstallments = [],
  bookingExpenses = [],
  settings,
  onSave,
  onDelete,
  onQuickCreateCustomer,
  onSaveQuickPackage,
  onOpenConfirmationCard,
  onOpenAccountingDoc,
}) {
  const [innerTab, setInnerTab] = useState('general') // 'general' | 'schedule' | 'finance'
  const [saving, setSaving] = useState(false)
  const [showQuickCust, setShowQuickCust] = useState(false)
  const [quickCustName, setQuickCustName] = useState('')
  const [quickCustPhone, setQuickCustPhone] = useState('')
  const [newGearText, setNewGearText] = useState('')
  const [showNewPkgForm, setShowNewPkgForm] = useState(false)
  const [savingPkg, setSavingPkg] = useState(false)
  const [newPkg, setNewPkg] = useState({
    name: '',
    job_type: 'Portrait',
    price: '',
    start_time: '09:00',
    end_time: '12:00',
  })

  const [form, setForm] = useState({
    id: null,
    booking_code: '',
    title: '',
    job_type: 'Wedding',
    customer_id: '',
    start_date: '',
    end_date: '',
    is_all_day: false,
    start_time: '08:00',
    end_time: '17:00',
    status: 'waiting_deposit',
    delivery_due_date: '',
    location_name: '',
    map_url: '',
    brief_url: '',
    gallery_url: '',
    run_sheet: [],
    gear_checklist: [],
    total_price: 0,
    vat_mode: 'none',
    has_wht_3: false,
    allow_overlap: false,
    overlap_reason: '',
    notes: '',
  })

  const [localInstallments, setLocalInstallments] = useState([])
  const [localExpenses, setLocalExpenses] = useState([])

  useEffect(() => {
    if (!isOpen) return
    setInnerTab('general')
    setShowQuickCust(false)

    if (booking) {
      setForm({
        ...booking,
        customer_id: booking.customer_id || '',
        start_time: booking.start_time ? booking.start_time.slice(0, 5) : '08:00',
        end_time: booking.end_time ? booking.end_time.slice(0, 5) : '17:00',
        delivery_due_date: booking.delivery_due_date || '',
        run_sheet: Array.isArray(booking.run_sheet) ? booking.run_sheet : [],
        gear_checklist: Array.isArray(booking.gear_checklist)
          ? booking.gear_checklist
          : [],
        allow_overlap: Boolean(booking.allow_overlap),
        overlap_reason: booking.overlap_reason || '',
      })
      setLocalInstallments(
        bookingInstallments.map((i) => ({ ...i }))
      )
      setLocalExpenses(
        bookingExpenses.map((e) => ({ ...e }))
      )
    } else {
      const today = defaultDate || new Date().toISOString().slice(0, 10)
      const nextNum = String(existingBookings.length + 1).padStart(3, '0')
      const yr = today.slice(0, 4)
      setForm({
        id: null,
        booking_code: `BK-${yr}-${nextNum}`,
        title: '',
        job_type: 'Wedding',
        customer_id: defaultCustomerId || '',
        start_date: today,
        end_date: today,
        is_all_day: false,
        start_time: '08:00',
        end_time: '17:00',
        status: 'waiting_deposit',
        delivery_due_date: addDays(today, 14),
        location_name: '',
        map_url: '',
        brief_url: '',
        gallery_url: '',
        run_sheet: [
          { time: '07:30', activity: 'ทีมงานถึงสถานที่ & เตรียมอุปกรณ์', note: '' },
          { time: '08:00', activity: 'เริ่มถ่ายทำช่วงเช้า', note: '' },
        ],
        gear_checklist: [],
        total_price: 0,
        vat_mode: 'none',
        has_wht_3: false,
        allow_overlap: false,
        overlap_reason: '',
        notes: '',
      })
      setLocalInstallments([])
      setLocalExpenses([])
    }
  }, [isOpen, booking, defaultDate, defaultCustomerId])

  // Real-time Conflict Prevention Engine
  const { hardConflicts, softWarnings } = useMemo(
    () => checkBookingConflicts(form, existingBookings),
    [form, existingBookings]
  )

  const isHardBlocked =
    hardConflicts.length > 0 &&
    (!form.allow_overlap || !form.overlap_reason.trim())

  const tax = useMemo(() => calculateBookingTax(form), [form])
  const paidSum = useMemo(
    () =>
      localInstallments
        .filter((i) => i.is_paid)
        .reduce((s, i) => s + Number(i.amount || 0), 0),
    [localInstallments]
  )
  const expenseSum = useMemo(
    () => localExpenses.reduce((s, e) => s + Number(e.amount || 0), 0),
    [localExpenses]
  )

  if (!isOpen) return null

  const handleQuickAddCustomer = async () => {
    if (!quickCustName.trim()) return
    const created = await onQuickCreateCustomer({
      name: quickCustName.trim(),
      phone: quickCustPhone.trim(),
      contact_channel: 'Line',
    })
    if (created?.id) {
      setForm((f) => ({ ...f, customer_id: created.id }))
      setQuickCustName('')
      setQuickCustPhone('')
      setShowQuickCust(false)
    }
  }

  const handleAddDefaultGear = () => {
    const defaults =
      Array.isArray(settings?.default_gear_list) &&
      settings.default_gear_list.length > 0
        ? settings.default_gear_list
        : DEFAULT_STUDIO_GEAR

    const existingNames = new Set(form.gear_checklist.map((g) => g.item))
    const toAdd = defaults
      .filter((name) => !existingNames.has(name))
      .map((name, idx) => ({
        id: `gear-${Date.now()}-${idx}`,
        item: name,
        checked: false,
      }))

    setForm((f) => ({
      ...f,
      gear_checklist: [...f.gear_checklist, ...toAdd],
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isHardBlocked) return
    setSaving(true)
    try {
      await onSave(form, localInstallments, localExpenses)
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl w-full max-w-4xl shadow-2xl border border-slate-200 flex flex-col max-h-[94vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-900 text-white flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-amber-400 font-semibold uppercase tracking-wide">
              {booking ? `แก้ไขคิวงาน • ${form.booking_code}` : 'ลงคิวงานใหม่'}
            </p>
            <h2 className="font-display font-bold text-base sm:text-lg truncate">
              {form.title || 'รายละเอียดคิวงาน'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {booking && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenConfirmationCard(booking)}
                  className="hidden sm:flex px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold items-center gap-1.5 cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>ใบยืนยันคิว</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAccountingDoc(booking)}
                  className="hidden sm:flex px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>เอกสารบัญชี</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Inner Navigation Tabs */}
        <div className="px-5 pt-3 border-b border-slate-200 bg-slate-50 flex gap-2 overflow-x-auto">
          {[
            { id: 'general', label: '1. ข้อมูลคิว & เวลา' },
            { id: 'schedule', label: '2. Run Sheet & อุปกรณ์' },
            { id: 'finance', label: '3. การเงิน งวดรับ & ทีมงาน' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setInnerTab(t.id)}
              className={`px-4 py-2 text-xs font-semibold border-b-2 transition whitespace-nowrap cursor-pointer ${
                innerTab === t.id
                  ? 'border-amber-500 text-amber-700 bg-white rounded-t-lg'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* CONFLICT PREVENTION ENGINE ALERTS */}
          {hardConflicts.length > 0 && (
            <div className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-800 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <AlertOctagon className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-bold text-sm">
                    ตรวจพบคิวงานชนกันตรงๆ (Hard Conflict)!
                  </p>
                  {hardConflicts.map((c, idx) => (
                    <p key={idx}>
                      • ชนกับงาน <strong>&quot;{c.booking.title}&quot;</strong> ({c.timeLabel})
                    </p>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-red-200 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allow_overlap}
                    onChange={(e) =>
                      setForm({ ...form, allow_overlap: e.target.checked })
                    }
                    className="rounded border-red-400 text-red-600"
                  />
                  <span>ยืนยันรับงานซ้อน (เช่น ส่งทีมงานอีกชุดไปถ่าย)</span>
                </label>
                {form.allow_overlap && (
                  <input
                    type="text"
                    required
                    value={form.overlap_reason}
                    onChange={(e) =>
                      setForm({ ...form, overlap_reason: e.target.value })
                    }
                    placeholder="ระบุเหตุผลในการรับงานซ้อน เช่น ส่งทีมช่างภาพชุด B..."
                    className="w-full px-3 py-1.5 rounded-lg border border-red-300 bg-white text-xs text-slate-900"
                  />
                )}
              </div>
            </div>
          )}

          {softWarnings.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div className="text-xs space-y-1">
                <p className="font-bold">
                  คำเตือน: มีงานอื่นในวันเดียวกัน (Soft Warning — กรุณาเผื่อเวลาเดินทาง)
                </p>
                {softWarnings.map((w, idx) => (
                  <p key={idx}>
                    • งาน <strong>&quot;{w.booking.title}&quot;</strong> ({w.timeLabel}) —
                    ห่างกัน <strong>{w.gapLabel}</strong>
                  </p>
                ))}
              </div>
            </div>
          )}

          {/* TAB 1: GENERAL & LOCATION */}
          {innerTab === 'general' && (
            <div className="space-y-4">
              {/* Quick Package Selector */}
              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] font-bold text-amber-900">
                    เลือกแพ็กเกจด่วน (กรอกประเภท เวลา และราคาให้อัตโนมัติ):
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowNewPkgForm((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Plus className="w-3 h-3" />
                    <span>สร้างแพ็กเกจด่วน</span>
                  </button>
                </div>

                {showNewPkgForm && (
                  <div className="p-2.5 rounded-xl bg-white border border-amber-200 grid grid-cols-1 sm:grid-cols-6 gap-2">
                    <input
                      type="text"
                      value={newPkg.name}
                      onChange={(e) =>
                        setNewPkg((p) => ({ ...p, name: e.target.value }))
                      }
                      placeholder="ชื่อแพ็กเกจ *"
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <select
                      value={newPkg.job_type}
                      onChange={(e) =>
                        setNewPkg((p) => ({ ...p, job_type: e.target.value }))
                      }
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                    >
                      {JOB_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0"
                      value={newPkg.price}
                      onChange={(e) =>
                        setNewPkg((p) => ({ ...p, price: e.target.value }))
                      }
                      placeholder="ราคา (บาท)"
                      className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs"
                    />
                    <div className="flex items-center gap-1">
                      <input
                        type="time"
                        value={newPkg.start_time}
                        onChange={(e) =>
                          setNewPkg((p) => ({
                            ...p,
                            start_time: e.target.value,
                          }))
                        }
                        className="w-full px-1.5 py-1.5 rounded-lg border border-slate-300 text-[11px]"
                      />
                      <input
                        type="time"
                        value={newPkg.end_time}
                        onChange={(e) =>
                          setNewPkg((p) => ({
                            ...p,
                            end_time: e.target.value,
                          }))
                        }
                        className="w-full px-1.5 py-1.5 rounded-lg border border-slate-300 text-[11px]"
                      />
                    </div>
                    <button
                      type="button"
                      disabled={savingPkg || !newPkg.name.trim()}
                      onClick={async () => {
                        if (!newPkg.name.trim() || !onSaveQuickPackage) return
                        setSavingPkg(true)
                        try {
                          const pkgItem = {
                            id: `custom-${Date.now()}`,
                            name: newPkg.name.trim(),
                            job_type: newPkg.job_type,
                            price: Number(newPkg.price || 0),
                            start_time: newPkg.start_time || '09:00',
                            end_time: newPkg.end_time || '12:00',
                          }
                          await onSaveQuickPackage(pkgItem)
                          setForm((f) => ({
                            ...f,
                            title: f.title || pkgItem.name,
                            job_type: pkgItem.job_type,
                            total_price: pkgItem.price,
                            is_all_day: false,
                            start_time: pkgItem.start_time,
                            end_time: pkgItem.end_time,
                          }))
                          setNewPkg({
                            name: '',
                            job_type: 'Portrait',
                            price: '',
                            start_time: '09:00',
                            end_time: '12:00',
                          })
                          setShowNewPkgForm(false)
                        } finally {
                          setSavingPkg(false)
                        }
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
                    >
                      {savingPkg ? 'บันทึก...' : 'บันทึก & ใช้'}
                    </button>
                  </div>
                )}

                <div className="flex flex-wrap gap-1.5">
                  {[
                    ...DEFAULT_SERVICE_PACKAGES,
                    ...(Array.isArray(settings?.service_packages)
                      ? settings.service_packages
                      : []),
                  ].map((pkg) => (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          title: f.title || pkg.name,
                          job_type: pkg.job_type,
                          total_price: pkg.price,
                          is_all_day: false,
                          start_time: pkg.start_time,
                          end_time: pkg.end_time,
                        }))
                      }
                      className="px-2.5 py-1 rounded-lg bg-white hover:bg-amber-100 border border-amber-200 text-[11px] font-medium text-slate-800 cursor-pointer transition"
                    >
                      {pkg.name} • {formatBaht(pkg.price)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ชื่องาน *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="เช่น งานแต่งงาน คุณเอ & คุณบี (เช้า-เที่ยง)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    รหัสคิว
                  </label>
                  <input
                    type="text"
                    value={form.booking_code}
                    onChange={(e) =>
                      setForm({ ...form, booking_code: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ประเภทงาน
                  </label>
                  <select
                    value={form.job_type}
                    onChange={(e) =>
                      setForm({ ...form, job_type: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {JOB_TYPES.map((jt) => (
                      <option key={jt} value={jt}>
                        {jt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    สถานะงาน
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    {BOOKING_STATUSES.map((s) => (
                      <option key={s.key} value={s.key}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-slate-600">
                      ลูกค้า
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowQuickCust((v) => !v)}
                      className="text-[11px] font-semibold text-amber-700 hover:underline cursor-pointer"
                    >
                      + เพิ่มลูกค้าใหม่
                    </button>
                  </div>
                  <select
                    value={form.customer_id}
                    onChange={(e) =>
                      setForm({ ...form, customer_id: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white"
                  >
                    <option value="">-- เลือกลูกค้า --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.phone ? `(${c.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {showQuickCust && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    placeholder="ชื่อลูกค้าใหม่ *"
                    value={quickCustName}
                    onChange={(e) => setQuickCustName(e.target.value)}
                    className="flex-1 px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    placeholder="เบอร์โทร"
                    value={quickCustPhone}
                    onChange={(e) => setQuickCustPhone(e.target.value)}
                    className="sm:w-40 px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleQuickAddCustomer}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs cursor-pointer"
                  >
                    บันทึกลูกค้า
                  </button>
                </div>
              )}

              {/* Dates & Times */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      วันเริ่มงาน *
                    </label>
                    <input
                      type="date"
                      required
                      value={form.start_date}
                      onChange={(e) => {
                        const val = e.target.value
                        setForm((f) => ({
                          ...f,
                          start_date: val,
                          end_date: f.end_date < val ? val : f.end_date,
                        }))
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      วันจบงาน *
                    </label>
                    <input
                      type="date"
                      required
                      min={form.start_date}
                      value={form.end_date}
                      onChange={(e) =>
                        setForm({ ...form, end_date: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      วันครบกำหนดส่งไฟล์ (Due Date)
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="date"
                        value={form.delivery_due_date}
                        onChange={(e) =>
                          setForm({ ...form, delivery_due_date: e.target.value })
                        }
                        className="flex-1 px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            delivery_due_date: addDays(
                              f.end_date || f.start_date,
                              14
                            ),
                          }))
                        }
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>+14 วัน</span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_all_day}
                      onChange={(e) =>
                        setForm({ ...form, is_all_day: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    <span>งานเต็มวัน (All-day)</span>
                  </label>

                  {!form.is_all_day && (
                    <div className="flex items-center gap-2 text-xs">
                      <span>เวลาเริ่ม</span>
                      <input
                        type="time"
                        value={form.start_time}
                        onChange={(e) =>
                          setForm({ ...form, start_time: e.target.value })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                      <span>ถึง</span>
                      <input
                        type="time"
                        value={form.end_time}
                        onChange={(e) =>
                          setForm({ ...form, end_time: e.target.value })
                        }
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-sm"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Location & Links */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    สถานที่ถ่ายทำ
                  </label>
                  <input
                    type="text"
                    value={form.location_name}
                    onChange={(e) =>
                      setForm({ ...form, location_name: e.target.value })
                    }
                    placeholder="เช่น โรงแรมแมนดาริน โอเรียนเต็ล"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ลิงก์แผนที่ (Google Maps)
                  </label>
                  <div className="flex gap-1.5">
                    <input
                      type="url"
                      value={form.map_url}
                      onChange={(e) =>
                        setForm({ ...form, map_url: e.target.value })
                      }
                      placeholder="https://maps.google.com/..."
                      className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-sm"
                    />
                    {form.map_url && (
                      <a
                        href={form.map_url}
                        target="_blank"
                        rel="noreferrer"
                        className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ลิงก์ Moodboard / Brief
                  </label>
                  <input
                    type="url"
                    value={form.brief_url}
                    onChange={(e) =>
                      setForm({ ...form, brief_url: e.target.value })
                    }
                    placeholder="https://..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    ลิงก์แกลเลอรีส่งงาน
                  </label>
                  <input
                    type="url"
                    value={form.gallery_url}
                    onChange={(e) =>
                      setForm({ ...form, gallery_url: e.target.value })
                    }
                    placeholder="https://drive.google.com/..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  หมายเหตุเพิ่มเติม
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                />
              </div>
            </div>
          )}

          {/* TAB 2: RUN SHEET & GEAR CHECKLIST */}
          {innerTab === 'schedule' && (
            <div className="space-y-6">
              {/* Run Sheet */}
              <div className="space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    ตารางเวลาหน้างาน (Run Sheet)
                  </h3>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          run_sheet: [...f.run_sheet].sort((a, b) =>
                            (a.time || '').localeCompare(b.time || '')
                          ),
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-medium flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5" />
                      เรียงตามเวลา
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({
                          ...f,
                          run_sheet: [
                            ...f.run_sheet,
                            { time: '09:00', activity: '', note: '' },
                          ],
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      เพิ่มช่วงเวลา
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  {form.run_sheet.map((row, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200"
                    >
                      <input
                        type="time"
                        value={row.time}
                        onChange={(e) => {
                          const next = [...form.run_sheet]
                          next[idx] = { ...next[idx], time: e.target.value }
                          setForm({ ...form, run_sheet: next })
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs sm:w-28"
                      />
                      <input
                        type="text"
                        placeholder="กิจกรรม เช่น พิธีแห่ขันหมาก"
                        value={row.activity}
                        onChange={(e) => {
                          const next = [...form.run_sheet]
                          next[idx] = { ...next[idx], activity: e.target.value }
                          setForm({ ...form, run_sheet: next })
                        }}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                      <input
                        type="text"
                        placeholder="หมายเหตุ"
                        value={row.note}
                        onChange={(e) => {
                          const next = [...form.run_sheet]
                          next[idx] = { ...next[idx], note: e.target.value }
                          setForm({ ...form, run_sheet: next })
                        }}
                        className="sm:w-44 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            run_sheet: f.run_sheet.filter((_, i) => i !== idx),
                          }))
                        }
                        className="p-1.5 text-slate-400 hover:text-rose-600 self-end sm:self-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Gear Checklist */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="font-display font-bold text-sm text-slate-900">
                    เช็กลิสต์อุปกรณ์ (Gear Checklist)
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddDefaultGear}
                    className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <PackagePlus className="w-3.5 h-3.5" />
                    <span>+ เพิ่มชุดอุปกรณ์มาตรฐาน</span>
                  </button>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newGearText}
                    onChange={(e) => setNewGearText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault()
                        if (!newGearText.trim()) return
                        setForm((f) => ({
                          ...f,
                          gear_checklist: [
                            ...f.gear_checklist,
                            {
                              id: `g-${Date.now()}`,
                              item: newGearText.trim(),
                              checked: false,
                            },
                          ],
                        }))
                        setNewGearText('')
                      }
                    }}
                    placeholder="เพิ่มรายการอุปกรณ์เฉพาะงานนี้..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!newGearText.trim()) return
                      setForm((f) => ({
                        ...f,
                        gear_checklist: [
                          ...f.gear_checklist,
                          {
                            id: `g-${Date.now()}`,
                            item: newGearText.trim(),
                            checked: false,
                          },
                        ],
                      }))
                      setNewGearText('')
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    เพิ่ม
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {form.gear_checklist.map((g, idx) => (
                    <div
                      key={g.id || idx}
                      className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                        g.checked
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...form.gear_checklist]
                          next[idx] = { ...next[idx], checked: !next[idx].checked }
                          setForm({ ...form, gear_checklist: next })
                        }}
                        className="flex items-center gap-2 text-left flex-1 cursor-pointer"
                      >
                        {g.checked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span className={g.checked ? 'line-through' : ''}>
                          {g.item}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            gear_checklist: f.gear_checklist.filter(
                              (_, i) => i !== idx
                            ),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-600 ml-2 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: FINANCE, INSTALLMENTS & CREW */}
          {innerTab === 'finance' && (
            <div className="space-y-6">
              {/* Pricing & Tax */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      ราคาค่าจ้าง (บาท)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={form.total_price}
                      onChange={(e) =>
                        setForm({ ...form, total_price: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm font-semibold tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">
                      ภาษีมูลค่าเพิ่ม (VAT 7%)
                    </label>
                    <select
                      value={form.vat_mode}
                      onChange={(e) =>
                        setForm({ ...form, vat_mode: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm"
                    >
                      <option value="none">ไม่มี VAT</option>
                      <option value="exclude">ไม่รวม VAT (+7%)</option>
                      <option value="include">รวม VAT แล้ว (7%)</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-2 py-2.5 px-3 rounded-xl bg-white border border-slate-300 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.has_wht_3}
                      onChange={(e) =>
                        setForm({ ...form, has_wht_3: e.target.checked })
                      }
                    />
                    <span>หัก ณ ที่จ่าย 3% (WHT)</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-2 border-t border-slate-200 text-xs">
                  <div>
                    <span className="text-slate-500">ฐานภาษี</span>
                    <p className="font-bold tabular-nums">{formatBaht(tax.base)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">VAT 7%</span>
                    <p className="font-bold tabular-nums">{formatBaht(tax.vat)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">ยอดเรียกเก็บ</span>
                    <p className="font-bold tabular-nums">{formatBaht(tax.gross)}</p>
                  </div>
                  <div>
                    <span className="text-slate-500">หัก ณ ที่จ่าย 3%</span>
                    <p className="font-bold text-violet-600 tabular-nums">
                      -{formatBaht(tax.wht)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">ยอดรับสุทธิ</span>
                    <p className="font-bold text-emerald-600 tabular-nums">
                      {formatBaht(tax.netReceivable)}
                    </p>
                  </div>
                </div>
              </div>

              {/* Installments */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      งวดรับเงิน (Cash Basis)
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      รับแล้ว {formatBaht(paidSum)} • คงเหลือ{' '}
                      {formatBaht(Math.max(0, tax.netReceivable - paidSum))}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setLocalInstallments((prev) => [
                        ...prev,
                        {
                          id: `tmp-${Date.now()}`,
                          installment_no: prev.length + 1,
                          label:
                            prev.length === 0
                              ? 'มัดจำงวด 1'
                              : `งวดที่ ${prev.length + 1}`,
                          amount:
                            prev.length === 0
                              ? Math.round(tax.netReceivable * 0.5)
                              : Math.max(0, tax.netReceivable - paidSum),
                          due_date: form.start_date || '',
                          paid_date: '',
                          is_paid: false,
                          payment_method: 'โอนเงิน',
                          wht_50tawi_received: false,
                          note: '',
                        },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    เพิ่มงวดรับเงิน
                  </button>
                </div>

                <div className="space-y-2">
                  {localInstallments.map((inst, idx) => (
                    <div
                      key={inst.id || idx}
                      className="p-3 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-6 gap-2 items-center text-xs"
                    >
                      <input
                        type="text"
                        value={inst.label}
                        onChange={(e) => {
                          const next = [...localInstallments]
                          next[idx] = { ...next[idx], label: e.target.value }
                          setLocalInstallments(next)
                        }}
                        placeholder="ชื่อเรียกงวด"
                        className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={inst.amount}
                        onChange={(e) => {
                          const next = [...localInstallments]
                          next[idx] = { ...next[idx], amount: e.target.value }
                          setLocalInstallments(next)
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold tabular-nums"
                      />
                      <input
                        type="date"
                        value={inst.paid_date || ''}
                        onChange={(e) => {
                          const next = [...localInstallments]
                          next[idx] = {
                            ...next[idx],
                            paid_date: e.target.value,
                          }
                          setLocalInstallments(next)
                        }}
                        title="วันที่รับเงินจริง"
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                      <label className="flex items-center gap-1.5 font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(inst.is_paid)}
                          onChange={(e) => {
                            const next = [...localInstallments]
                            const checked = e.target.checked
                            next[idx] = {
                              ...next[idx],
                              is_paid: checked,
                              paid_date:
                                checked && !next[idx].paid_date
                                  ? new Date().toISOString().slice(0, 10)
                                  : next[idx].paid_date,
                            }
                            setLocalInstallments(next)
                          }}
                        />
                        <span
                          className={
                            inst.is_paid ? 'text-emerald-600' : 'text-slate-600'
                          }
                        >
                          รับเงินแล้ว
                        </span>
                      </label>
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setLocalInstallments((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Crew & Expenses */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-display font-bold text-sm text-slate-900">
                      ทีมงาน ผู้ช่วย &amp; ต้นทุนงาน
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      ต้นทุนรวม {formatBaht(expenseSum)} • กำไรเบื้องต้น{' '}
                      <strong className="text-emerald-600">
                        {formatBaht(tax.base - expenseSum)}
                      </strong>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setLocalExpenses((prev) => [
                        ...prev,
                        {
                          id: `tmp-exp-${Date.now()}`,
                          category: 'crew',
                          title: '',
                          crew_role: 'ช่างภาพ 2',
                          amount: 0,
                          expense_date: form.start_date || '',
                          is_paid: false,
                        },
                      ])
                    }
                    className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    เพิ่มทีมงาน / ค่าใช้จ่าย
                  </button>
                </div>

                <div className="space-y-2">
                  {localExpenses.map((exp, idx) => (
                    <div
                      key={exp.id || idx}
                      className="p-3 rounded-xl bg-white border border-slate-200 grid grid-cols-1 sm:grid-cols-6 gap-2 items-center text-xs"
                    >
                      <select
                        value={exp.category}
                        onChange={(e) => {
                          const next = [...localExpenses]
                          next[idx] = { ...next[idx], category: e.target.value }
                          setLocalExpenses(next)
                        }}
                        className="px-2 py-1.5 rounded-lg border border-slate-300 bg-white"
                      >
                        {EXPENSE_CATEGORIES.map((c) => (
                          <option key={c.key} value={c.key}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        placeholder="ชื่อทีมงาน / รายการ"
                        value={exp.title}
                        onChange={(e) => {
                          const next = [...localExpenses]
                          next[idx] = { ...next[idx], title: e.target.value }
                          setLocalExpenses(next)
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                      <input
                        type="text"
                        placeholder={
                          exp.category === 'crew' ? 'ตำแหน่ง เช่น ผู้ช่วยไฟ' : 'รายละเอียด'
                        }
                        value={exp.crew_role || ''}
                        onChange={(e) => {
                          const next = [...localExpenses]
                          next[idx] = { ...next[idx], crew_role: e.target.value }
                          setLocalExpenses(next)
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300"
                      />
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        value={exp.amount}
                        onChange={(e) => {
                          const next = [...localExpenses]
                          next[idx] = { ...next[idx], amount: e.target.value }
                          setLocalExpenses(next)
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-slate-300 font-semibold tabular-nums"
                      />
                      <input
                        type="date"
                        value={exp.expense_date || ''}
                        onChange={(e) => {
                          const next = [...localExpenses]
                          next[idx] = {
                            ...next[idx],
                            expense_date: e.target.value,
                          }
                          setLocalExpenses(next)
                        }}
                        className="px-2 py-1.5 rounded-lg border border-slate-300"
                      />
                      <div className="flex items-center justify-between gap-2">
                        <label className="flex items-center gap-1 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(exp.is_paid)}
                            onChange={(e) => {
                              const next = [...localExpenses]
                              next[idx] = {
                                ...next[idx],
                                is_paid: e.target.checked,
                              }
                              setLocalExpenses(next)
                            }}
                          />
                          <span>จ่ายแล้ว</span>
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            setLocalExpenses((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              {booking && (
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`ยืนยันลบคิวงาน "${booking.title}" ?`)) {
                      onDelete(booking.id)
                      onClose()
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>ลบคิวงาน</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                disabled={saving || isHardBlocked}
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              >
                <Save className="w-4 h-4" />
                <span>
                  {saving
                    ? 'กำลังบันทึก...'
                    : isHardBlocked
                    ? 'ติดคิวชน (ล็อกการบันทึก)'
                    : 'บันทึกคิวงาน'}
                </span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
