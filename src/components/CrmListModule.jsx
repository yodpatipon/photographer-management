import { useMemo, useState } from 'react'
import {
  Search,
  Users,
  ListChecks,
  Plus,
  FileText,
  Image as ImageIcon,
  Phone,
  MapPin,
  Calendar,
  Edit3,
  X,
} from 'lucide-react'
import { STATUS_MAP, BOOKING_STATUSES } from '../lib/constants'
import { calculateBookingTax, formatBaht, formatThaiDate } from '../lib/finance'

const EMPTY_CUSTOMER = {
  name: '',
  contact_channel: 'Line',
  phone: '',
  instagram: '',
  facebook: '',
  email: '',
  tax_id: '',
  address: '',
  notes: '',
}

export default function CrmListModule({
  bookings = [],
  customers = [],
  installments = [],
  expenses = [],
  onSelectBooking,
  onNewBookingForCustomer,
  onOpenConfirmationCard,
  onOpenAccountingDoc,
  onSaveCustomer,
}) {
  const [subTab, setSubTab] = useState('bookings') // 'bookings' | 'customers'
  const [query, setQuery] = useState('')
  const [statusScope, setStatusScope] = useState('incomplete') // 'incomplete' | 'all' | 'delivered'
  const [selectedYear, setSelectedYear] = useState('all')
  const [showCustomerForm, setShowCustomerForm] = useState(false)
  const [editingCustomerId, setEditingCustomerId] = useState(null)
  const [newCustomer, setNewCustomer] = useState(EMPTY_CUSTOMER)

  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  )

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

  const incompleteCount = useMemo(
    () => bookings.filter((b) => b.status !== 'delivered').length,
    [bookings]
  )

  // Real-time search + statusScope + year filter
  const filteredBookings = useMemo(() => {
    const q = query.trim().toLowerCase()
    return bookings.filter((b) => {
      if (statusScope === 'incomplete' && b.status === 'delivered') return false
      if (statusScope === 'delivered' && b.status !== 'delivered') return false
      if (selectedYear !== 'all') {
        const y = b.start_date ? Number(b.start_date.slice(0, 4)) : null
        if (y !== Number(selectedYear)) return false
      }
      if (!q) return true
      const custName = (customerMap[b.customer_id]?.name || '').toLowerCase()
      const title = (b.title || '').toLowerCase()
      const loc = (b.location_name || '').toLowerCase()
      const code = (b.booking_code || '').toLowerCase()
      const crewMatch = expenses.some(
        (e) =>
          e.booking_id === b.id &&
          (e.title || '').toLowerCase().includes(q)
      )
      return (
        title.includes(q) ||
        custName.includes(q) ||
        loc.includes(q) ||
        code.includes(q) ||
        crewMatch
      )
    })
  }, [bookings, customerMap, expenses, query, statusScope, selectedYear])

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return customers
    return customers.filter(
      (c) =>
        (c.name || '').toLowerCase().includes(q) ||
        (c.phone || '').toLowerCase().includes(q) ||
        (c.instagram || '').toLowerCase().includes(q) ||
        (c.facebook || '').toLowerCase().includes(q) ||
        (c.contact_channel || '').toLowerCase().includes(q)
    )
  }, [customers, query])

  const handleOpenNewCustomer = () => {
    setEditingCustomerId(null)
    setNewCustomer(EMPTY_CUSTOMER)
    setShowCustomerForm((v) => (editingCustomerId ? true : !v))
  }

  const handleStartEditCustomer = (c) => {
    setEditingCustomerId(c.id)
    setNewCustomer({
      name: c.name || '',
      contact_channel: c.contact_channel || 'Line',
      phone: c.phone || '',
      instagram: c.instagram || '',
      facebook: c.facebook || '',
      email: c.email || '',
      tax_id: c.tax_id || '',
      address: c.address || '',
      notes: c.notes || '',
    })
    setShowCustomerForm(true)
  }

  const handleSaveCustomerSubmit = async (e) => {
    e.preventDefault()
    if (!newCustomer.name.trim()) return
    await onSaveCustomer(
      editingCustomerId ? { ...newCustomer, id: editingCustomerId } : newCustomer
    )
    setNewCustomer(EMPTY_CUSTOMER)
    setEditingCustomerId(null)
    setShowCustomerForm(false)
  }

  return (
    <div className="space-y-5">
      {/* Header & Tabs */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl w-fit">
            <button
              type="button"
              onClick={() => setSubTab('bookings')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === 'bookings'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListChecks className="w-4 h-4" />
              <span>รายการคิวงาน ({incompleteCount}/{bookings.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('customers')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                subTab === 'customers'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>ฐานข้อมูลลูกค้า ({customers.length})</span>
            </button>
          </div>

          <div className="flex items-center gap-2 flex-1 md:max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  subTab === 'bookings'
                    ? 'ค้นหาชื่องาน, ลูกค้า, สถานที่, ชื่อทีมงาน...'
                    : 'ค้นหาชื่อลูกค้า, เบอร์, IG, FB...'
                }
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
              />
            </div>
            {subTab === 'customers' && (
              <button
                type="button"
                onClick={handleOpenNewCustomer}
                className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>เพิ่มลูกค้า</span>
              </button>
            )}
          </div>
        </div>

        {/* Bookings Status Scope & Year Filters */}
        {subTab === 'bookings' && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'incomplete', label: 'งานที่ยังไม่สำเร็จ / ยังไม่ถ่าย' },
                { key: 'all', label: 'คิวงานทั้งหมด' },
                { key: 'delivered', label: 'ส่งงานครบแล้ว' },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setStatusScope(opt.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    statusScope === opt.key
                      ? 'bg-amber-500 text-slate-950 shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-700 outline-none focus:border-amber-400"
              >
                <option value="all">ทุกปี</option>
                {yearOptions.map((y) => (
                  <option key={y} value={String(y)}>
                    ปี {y + 543} ({y})
                  </option>
                ))}
              </select>
              <span className="text-xs text-slate-400 tabular-nums">
                แสดง {filteredBookings.length} งาน
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Customer Popup Modal */}
      {subTab === 'customers' && showCustomerForm && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4"
          onClick={() => {
            setShowCustomerForm(false)
            setEditingCustomerId(null)
            setNewCustomer(EMPTY_CUSTOMER)
          }}
        >
          <form
            onSubmit={handleSaveCustomerSubmit}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingCustomerId
                  ? 'แก้ไขข้อมูลลูกค้า'
                  : 'เพิ่มลูกค้าใหม่เข้าฐานข้อมูล'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setShowCustomerForm(false)
                  setEditingCustomerId(null)
                  setNewCustomer(EMPTY_CUSTOMER)
                }}
                className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 hover:bg-slate-200/70 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[70vh] overflow-y-auto">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ชื่อลูกค้า / บริษัท *
                </label>
                <input
                  required
                  autoFocus
                  placeholder="ชื่อลูกค้า / บริษัท"
                  value={newCustomer.name}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, name: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ช่องทางติดต่อหลัก
                </label>
                <select
                  value={newCustomer.contact_channel}
                  onChange={(e) =>
                    setNewCustomer({
                      ...newCustomer,
                      contact_channel: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white outline-none focus:border-amber-500"
                >
                  <option value="Line">Line</option>
                  <option value="IG">IG</option>
                  <option value="FB">FB</option>
                  <option value="Phone">Phone</option>
                  <option value="Email">Email</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  เบอร์โทรศัพท์
                </label>
                <input
                  placeholder="08x-xxx-xxxx"
                  value={newCustomer.phone}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, phone: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Instagram
                </label>
                <input
                  placeholder="@username"
                  value={newCustomer.instagram}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, instagram: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Facebook
                </label>
                <input
                  placeholder="ชื่อเฟซ / ลิงก์"
                  value={newCustomer.facebook}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, facebook: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  อีเมล
                </label>
                <input
                  placeholder="email@example.com"
                  value={newCustomer.email}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, email: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  เลขผู้เสียภาษี
                </label>
                <input
                  placeholder="สำหรับออกใบแจ้งหนี้ / ใบเสร็จ"
                  value={newCustomer.tax_id}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, tax_id: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  ที่อยู่
                </label>
                <input
                  placeholder="ที่อยู่สำหรับออกเอกสาร"
                  value={newCustomer.address}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, address: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  หมายเหตุ
                </label>
                <textarea
                  rows={2}
                  placeholder="บันทึกเพิ่มเติมเกี่ยวกับลูกค้า"
                  value={newCustomer.notes}
                  onChange={(e) =>
                    setNewCustomer({ ...newCustomer, notes: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm outline-none focus:border-amber-500"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowCustomerForm(false)
                  setEditingCustomerId(null)
                  setNewCustomer(EMPTY_CUSTOMER)
                }}
                className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-100"
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
              >
                {editingCustomerId ? 'บันทึกการแก้ไข' : 'บันทึกลูกค้า'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* BOOKINGS LIST TAB */}
      {subTab === 'bookings' && (
        <div className="space-y-3">
          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              ไม่พบคิวงานที่ตรงกับคำค้นหา
            </div>
          ) : (
            filteredBookings.map((b) => {
              const st = STATUS_MAP[b.status] || BOOKING_STATUSES[0]
              const cust = customerMap[b.customer_id]
              const tax = calculateBookingTax(b)
              const paid = installments
                .filter((i) => i.booking_id === b.id && i.is_paid)
                .reduce((s, i) => s + Number(i.amount || 0), 0)
              const remaining = Math.max(0, tax.netReceivable - paid)

              return (
                <div
                  key={b.id}
                  onClick={() => onSelectBooking(b)}
                  className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-amber-300 hover:shadow-sm transition cursor-pointer flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {b.booking_code || 'BK'}
                      </span>
                      <span
                        className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${st.bg} ${st.text} ${st.border}`}
                      >
                        {st.label}
                      </span>
                      <span className="text-xs text-slate-500">{b.job_type}</span>
                    </div>

                    <h3 className="font-display font-bold text-base text-slate-900 truncate">
                      {b.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="flex items-center gap-1">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        {cust?.name || 'ไม่ระบุลูกค้า'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formatThaiDate(b.start_date)}
                        {b.end_date !== b.start_date &&
                          ` - ${formatThaiDate(b.end_date)}`}
                      </span>
                      {b.location_name && (
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-400" />
                          {b.location_name}
                        </span>
                      )}
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-3 shrink-0"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-right mr-2">
                      <p className="text-[11px] text-slate-500">
                        ยอดสุทธิ {formatBaht(tax.netReceivable)}
                      </p>
                      <p
                        className={`text-sm font-bold tabular-nums ${
                          remaining > 0 ? 'text-amber-600' : 'text-emerald-600'
                        }`}
                      >
                        {remaining > 0
                          ? `ค้าง ${formatBaht(remaining)}`
                          : 'ชำระครบแล้ว'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenConfirmationCard(b)}
                      className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5" />
                      <span>ใบยืนยันคิว</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenAccountingDoc(b)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>เอกสารบัญชี</span>
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* CUSTOMERS CRM TAB */}
      {subTab === 'customers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCustomers.length === 0 ? (
            <div className="md:col-span-2 bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-400">
              ยังไม่มีข้อมูลลูกค้า
            </div>
          ) : (
            filteredCustomers.map((c) => {
              const custBookings = bookings.filter((b) => b.customer_id === c.id)
              const ltv = custBookings.reduce(
                (s, b) => s + calculateBookingTax(b).netReceivable,
                0
              )

              return (
                <div
                  key={c.id}
                  className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display font-bold text-base text-slate-900">
                        {c.name}
                      </h3>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-0.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                          {c.contact_channel}
                        </span>
                        {c.phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {c.phone}
                          </span>
                        )}
                        {c.instagram && (
                          <span className="px-2 py-0.5 rounded bg-pink-50 text-pink-700 font-medium">
                            IG: {c.instagram}
                          </span>
                        )}
                        {c.facebook && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                            FB: {c.facebook}
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] text-slate-400">ยอดจ้างสะสม (LTV)</p>
                      <p className="font-display font-bold text-sm text-emerald-600 tabular-nums">
                        {formatBaht(ltv)}
                      </p>
                    </div>
                  </div>

                  {/* Job history */}
                  <div className="bg-slate-50 rounded-xl p-3 space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-500">
                      ประวัติการจ้างงาน ({custBookings.length} งาน)
                    </p>
                    {custBookings.length === 0 ? (
                      <p className="text-xs text-slate-400">ยังไม่มีประวัติคิวงาน</p>
                    ) : (
                      custBookings.slice(0, 4).map((b) => (
                        <div
                          key={b.id}
                          onClick={() => onSelectBooking(b)}
                          className="flex items-center justify-between text-xs text-slate-700 hover:text-amber-700 cursor-pointer"
                        >
                          <span className="truncate">{b.title}</span>
                          <span className="text-slate-400 shrink-0 ml-2">
                            {formatThaiDate(b.start_date)}
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleStartEditCustomer(c)}
                      className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>แก้ไข</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNewBookingForCustomer(c.id)}
                      className="flex-1 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>ลงคิวใหม่ให้ลูกค้ารายนี้</span>
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
