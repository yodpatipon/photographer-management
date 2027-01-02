import { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { supabase } from './lib/supabase'
import AuthView from './components/AuthView'
import Layout from './components/Layout'
import CalendarModule from './components/CalendarModule'
import KanbanModule from './components/KanbanModule'
import BookingFormModal from './components/BookingFormModal'
import UrgentAlertsBanner from './components/UrgentAlertsBanner'
import ToastContainer from './components/ToastContainer'
import ErrorBoundary from './components/ErrorBoundary'

const FinanceModule = lazy(() => import('./components/FinanceModule'))
const CrmListModule = lazy(() => import('./components/CrmListModule'))
const SettingsModule = lazy(() => import('./components/SettingsModule'))
const ConfirmationCardModal = lazy(() => import('./components/ConfirmationCardModal'))
const AccountingDocModal = lazy(() => import('./components/AccountingDocModal'))

const VALID_TABS = ['calendar', 'kanban', 'finance', 'crm', 'settings']

function getInitialTab() {
  const hash = window.location.hash.replace('#/', '').replace('#', '')
  return VALID_TABS.includes(hash) ? hash : 'calendar'
}

function ModuleLoader() {
  return (
    <div className="py-20 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
      <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
      <span>กำลังโหลดโมดูล...</span>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [dataLoading, setDataLoading] = useState(false)

  const [activeTab, setActiveTab] = useState(getInitialTab)

  const [settings, setSettings] = useState(null)
  const [customers, setCustomers] = useState([])
  const [bookings, setBookings] = useState([])
  const [installments, setInstallments] = useState([])
  const [expenses, setExpenses] = useState([])
  const [toasts, setToasts] = useState([])

  // Modals state
  const [bookingModal, setBookingModal] = useState({
    isOpen: false,
    booking: null,
    defaultDate: null,
    defaultCustomerId: null,
  })
  const [confirmCardBooking, setConfirmCardBooking] = useState(null)
  const [accountingDocBooking, setAccountingDocBooking] = useState(null)

  const addToast = useCallback((message, type = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    setToasts((prev) => [...prev, { id, message, type }])
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 4000)
  }, [])

  const handleTabChange = (tab) => {
    setActiveTab(tab)
    window.location.hash = `#/${tab}`
  }

  // Sync activeTab when user navigates via browser back/forward or URL hash
  useEffect(() => {
    const onHashChange = () => {
      setActiveTab(getInitialTab())
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  // Listen to Supabase Auth state
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session: s } }) => {
      setSession(s)
      setAuthLoading(false)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s)
      setAuthLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  // Fetch all 5 tables when authenticated
  const fetchAllData = useCallback(async (userId) => {
    if (!userId) return
    setDataLoading(true)
    try {
      const [
        { data: settingsData },
        { data: custData },
        { data: bookData },
        { data: instData },
        { data: expData },
      ] = await Promise.all([
        supabase
          .from('user_settings')
          .select('*')
          .eq('user_id', userId)
          .maybeSingle(),
        supabase
          .from('customers')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('bookings')
          .select('*')
          .order('start_date', { ascending: true }),
        supabase
          .from('installments')
          .select('*')
          .order('installment_no', { ascending: true }),
        supabase
          .from('booking_expenses')
          .select('*')
          .order('created_at', { ascending: true }),
      ])

      setSettings(settingsData || null)
      setCustomers(custData || [])
      setBookings(bookData || [])
      setInstallments(instData || [])
      setExpenses(expData || [])
    } finally {
      setDataLoading(false)
    }
  }, [])

  useEffect(() => {
    if (session?.user?.id) {
      fetchAllData(session.user.id)
    } else {
      setSettings(null)
      setCustomers([])
      setBookings([])
      setInstallments([])
      setExpenses([])
    }
  }, [session?.user?.id, fetchAllData])

  const customerMap = useMemo(
    () => Object.fromEntries(customers.map((c) => [c.id, c])),
    [customers]
  )

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  // Save Studio Settings
  const handleSaveSettings = async (form) => {
    const userId = session?.user?.id
    if (!userId) return
    const payload = {
      user_id: userId,
      studio_name: form.studio_name,
      owner_name: form.owner_name,
      phone: form.phone,
      line_id: form.line_id,
      ig_handle: form.ig_handle,
      tax_id: form.tax_id,
      address: form.address,
      bank_name: form.bank_name,
      bank_account_no: form.bank_account_no,
      bank_account_name: form.bank_account_name,
      logo_url: form.logo_url,
      default_gear_list: form.default_gear_list,
      service_packages:
        form.service_packages ?? settings?.service_packages ?? [],
    }
    const { data, error } = await supabase
      .from('user_settings')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single()
    if (error) {
      addToast('บันทึกการตั้งค่าไม่สำเร็จ: ' + error.message, 'error')
      return
    }
    setSettings(data)
    addToast('บันทึกข้อมูลสตูดิโอเรียบร้อยแล้ว')
  }

  // Save Custom Quick Package
  const handleSaveQuickPackage = async (pkg) => {
    const userId = session?.user?.id
    if (!userId) return
    const nextPackages = [
      ...(Array.isArray(settings?.service_packages)
        ? settings.service_packages
        : []),
      pkg,
    ]
    const payload = {
      user_id: userId,
      studio_name: settings?.studio_name || '',
      owner_name: settings?.owner_name || '',
      phone: settings?.phone || '',
      line_id: settings?.line_id || '',
      ig_handle: settings?.ig_handle || '',
      tax_id: settings?.tax_id || '',
      address: settings?.address || '',
      bank_name: settings?.bank_name || '',
      bank_account_no: settings?.bank_account_no || '',
      bank_account_name: settings?.bank_account_name || '',
      logo_url: settings?.logo_url || '',
      default_gear_list: settings?.default_gear_list || [],
      service_packages: nextPackages,
    }
    const { data, error } = await supabase
      .from('user_settings')
      .upsert(payload, { onConflict: 'user_id' })
      .select()
      .single()
    if (error) {
      addToast('บันทึกแพ็กเกจด่วนไม่สำเร็จ: ' + error.message, 'error')
      return
    }
    setSettings(data)
    addToast(`บันทึกแพ็กเกจด่วน "${pkg.name}" เรียบร้อยแล้ว`)
  }

  // Create or Update Customer
  const handleSaveCustomer = async (cust) => {
    const userId = session?.user?.id
    if (!userId) return null

    const payload = {
      name: cust.name,
      contact_channel: cust.contact_channel || 'Line',
      phone: cust.phone || '',
      instagram: cust.instagram || '',
      facebook: cust.facebook || '',
      email: cust.email || '',
      tax_id: cust.tax_id || '',
      address: cust.address || '',
      notes: cust.notes || '',
    }

    if (cust.id) {
      const { data, error } = await supabase
        .from('customers')
        .update(payload)
        .eq('id', cust.id)
        .eq('user_id', userId)
        .select()
        .single()
      if (error) {
        addToast('แก้ไขข้อมูลลูกค้าไม่สำเร็จ: ' + error.message, 'error')
        return null
      }
      setCustomers((prev) => prev.map((c) => (c.id === data.id ? data : c)))
      addToast(`อัปเดตข้อมูล "${data.name}" เรียบร้อยแล้ว`)
      return data
    }

    const { data, error } = await supabase
      .from('customers')
      .insert({
        user_id: userId,
        ...payload,
      })
      .select()
      .single()
    if (error) {
      addToast('บันทึกลูกค้าไม่สำเร็จ: ' + error.message, 'error')
      return null
    }
    setCustomers((prev) => [data, ...prev])
    addToast(`เพิ่มลูกค้า "${data.name}" เรียบร้อยแล้ว`)
    return data
  }

  // Save Booking + Installments + Expenses
  const handleSaveBooking = async (form, localInst, localExp) => {
    const userId = session?.user?.id
    if (!userId) return

    const bookingPayload = {
      user_id: userId,
      customer_id: form.customer_id || null,
      booking_code: form.booking_code,
      title: form.title,
      job_type: form.job_type,
      start_date: form.start_date,
      end_date: form.end_date,
      is_all_day: Boolean(form.is_all_day),
      start_time: form.is_all_day ? null : form.start_time || null,
      end_time: form.is_all_day ? null : form.end_time || null,
      status: form.status,
      delivery_due_date: form.delivery_due_date || null,
      location_name: form.location_name || '',
      map_url: form.map_url || '',
      brief_url: form.brief_url || '',
      gallery_url: form.gallery_url || '',
      run_sheet: form.run_sheet || [],
      gear_checklist: form.gear_checklist || [],
      total_price: Number(form.total_price) || 0,
      vat_mode: form.vat_mode || 'none',
      has_wht_3: Boolean(form.has_wht_3),
      allow_overlap: Boolean(form.allow_overlap),
      overlap_reason: form.overlap_reason || '',
      notes: form.notes || '',
    }

    let savedBooking
    if (form.id) {
      const { data, error } = await supabase
        .from('bookings')
        .update(bookingPayload)
        .eq('id', form.id)
        .select()
        .single()
      if (error) {
        addToast('อัปเดตคิวงานไม่สำเร็จ: ' + error.message, 'error')
        return
      }
      savedBooking = data
    } else {
      const { data, error } = await supabase
        .from('bookings')
        .insert(bookingPayload)
        .select()
        .single()
      if (error) {
        addToast('สร้างคิวงานไม่สำเร็จ: ' + error.message, 'error')
        return
      }
      savedBooking = data
    }

    // Sync Installments (replace for this booking)
    await supabase
      .from('installments')
      .delete()
      .eq('booking_id', savedBooking.id)

    if (localInst.length > 0) {
      const instRows = localInst.map((i, idx) => ({
        user_id: userId,
        booking_id: savedBooking.id,
        installment_no: idx + 1,
        label: i.label || `งวดที่ ${idx + 1}`,
        amount: Number(i.amount) || 0,
        due_date: i.due_date || null,
        paid_date: i.paid_date || null,
        is_paid: Boolean(i.is_paid),
        payment_method: i.payment_method || 'โอนเงิน',
        wht_50tawi_received: Boolean(i.wht_50tawi_received),
        note: i.note || '',
      }))
      await supabase.from('installments').insert(instRows)
    }

    // Sync Expenses (replace for this booking)
    await supabase
      .from('booking_expenses')
      .delete()
      .eq('booking_id', savedBooking.id)

    if (localExp.length > 0) {
      const expRows = localExp
        .filter((e) => e.title?.trim())
        .map((e) => ({
          user_id: userId,
          booking_id: savedBooking.id,
          category: e.category || 'other',
          title: e.title.trim(),
          crew_role: e.crew_role || '',
          amount: Number(e.amount) || 0,
          expense_date: e.expense_date || savedBooking.start_date,
          is_paid: Boolean(e.is_paid),
        }))
      if (expRows.length > 0) {
        await supabase.from('booking_expenses').insert(expRows)
      }
    }

    await fetchAllData(userId)
    addToast(
      form.id
        ? `อัปเดตคิว "${savedBooking.title}" เรียบร้อยแล้ว`
        : `บันทึกคิวงาน "${savedBooking.title}" เรียบร้อยแล้ว`
    )
  }

  const handleDeleteBooking = async (bookingId) => {
    const { error } = await supabase.from('bookings').delete().eq('id', bookingId)
    if (error) {
      addToast('ลบคิวงานไม่สำเร็จ: ' + error.message, 'error')
      return
    }
    setBookings((prev) => prev.filter((b) => b.id !== bookingId))
    setInstallments((prev) => prev.filter((i) => i.booking_id !== bookingId))
    setExpenses((prev) => prev.filter((e) => e.booking_id !== bookingId))
    addToast('ลบคิวงานเรียบร้อยแล้ว', 'info')
  }

  const handleStatusChange = async (bookingId, newStatus) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
    )
    const { error } = await supabase
      .from('bookings')
      .update({ status: newStatus })
      .eq('id', bookingId)
    if (error) {
      addToast('อัปเดตสถานะไม่สำเร็จ: ' + error.message, 'error')
      fetchAllData(session?.user?.id)
    } else {
      addToast('อัปเดตสถานะงานแล้ว')
    }
  }

  const handleToggle50Tawi = async (instId, received) => {
    setInstallments((prev) =>
      prev.map((i) =>
        i.id === instId ? { ...i, wht_50tawi_received: received } : i
      )
    )
    const { error } = await supabase
      .from('installments')
      .update({ wht_50tawi_received: received })
      .eq('id', instId)
    if (error) {
      addToast('อัปเดตสถานะ 50 ทวิ ไม่สำเร็จ: ' + error.message, 'error')
    } else {
      addToast(received ? 'บันทึกว่าได้รับใบ 50 ทวิ แล้ว' : 'เปลี่ยนเป็นรอใบ 50 ทวิ')
    }
  }

  // Import JSON Backup safely under current user_id
  const handleImportJsonBackup = async (json) => {
    const userId = session?.user?.id
    if (!userId) return

    if (Array.isArray(json.user_settings) && json.user_settings[0]) {
      await handleSaveSettings(json.user_settings[0])
    }

    const custIdMap = {}
    if (Array.isArray(json.customers)) {
      for (const c of json.customers) {
        const { data } = await supabase
          .from('customers')
          .insert({
            user_id: userId,
            name: c.name || 'ลูกค้า',
            contact_channel: c.contact_channel || 'Line',
            phone: c.phone || '',
            email: c.email || '',
            tax_id: c.tax_id || '',
            address: c.address || '',
            notes: c.notes || '',
          })
          .select()
          .single()
        if (data && c.id) custIdMap[c.id] = data.id
      }
    }

    const bookIdMap = {}
    if (Array.isArray(json.bookings)) {
      for (const b of json.bookings) {
        const { data } = await supabase
          .from('bookings')
          .insert({
            user_id: userId,
            customer_id: custIdMap[b.customer_id] || null,
            booking_code: b.booking_code || '',
            title: b.title || 'คิวงานนำเข้า',
            job_type: b.job_type || 'Wedding',
            start_date: b.start_date,
            end_date: b.end_date || b.start_date,
            is_all_day: Boolean(b.is_all_day),
            start_time: b.start_time || null,
            end_time: b.end_time || null,
            status: b.status || 'waiting_deposit',
            delivery_due_date: b.delivery_due_date || null,
            location_name: b.location_name || '',
            map_url: b.map_url || '',
            brief_url: b.brief_url || '',
            gallery_url: b.gallery_url || '',
            run_sheet: b.run_sheet || [],
            gear_checklist: b.gear_checklist || [],
            total_price: Number(b.total_price) || 0,
            vat_mode: b.vat_mode || 'none',
            has_wht_3: Boolean(b.has_wht_3),
            allow_overlap: Boolean(b.allow_overlap),
            overlap_reason: b.overlap_reason || '',
            notes: b.notes || '',
          })
          .select()
          .single()
        if (data && b.id) bookIdMap[b.id] = data.id
      }
    }

    if (Array.isArray(json.installments)) {
      const rows = json.installments
        .filter((i) => bookIdMap[i.booking_id])
        .map((i) => ({
          user_id: userId,
          booking_id: bookIdMap[i.booking_id],
          installment_no: i.installment_no || 1,
          label: i.label || 'งวดชำระ',
          amount: Number(i.amount) || 0,
          due_date: i.due_date || null,
          paid_date: i.paid_date || null,
          is_paid: Boolean(i.is_paid),
          payment_method: i.payment_method || 'โอนเงิน',
          wht_50tawi_received: Boolean(i.wht_50tawi_received),
          note: i.note || '',
        }))
      if (rows.length > 0) await supabase.from('installments').insert(rows)
    }

    if (Array.isArray(json.booking_expenses)) {
      const rows = json.booking_expenses
        .filter((e) => bookIdMap[e.booking_id])
        .map((e) => ({
          user_id: userId,
          booking_id: bookIdMap[e.booking_id],
          category: e.category || 'other',
          title: e.title || 'ค่าใช้จ่าย',
          crew_role: e.crew_role || '',
          amount: Number(e.amount) || 0,
          expense_date: e.expense_date || null,
          is_paid: Boolean(e.is_paid),
        }))
      if (rows.length > 0) await supabase.from('booking_expenses').insert(rows)
    }

    await fetchAllData(userId)
    addToast('นำเข้าข้อมูลสำรอง (JSON) เรียบร้อยแล้ว')
  }

  // Live sidebar badge counts (memoized O(N))
  const navBadges = useMemo(() => {
    const upcomingCount = bookings.filter(
      (b) => b.status === 'waiting_deposit' || b.status === 'confirmed'
    ).length
    const incompleteCount = bookings.filter(
      (b) => b.status !== 'delivered'
    ).length
    return {
      calendar: upcomingCount,
      kanban: incompleteCount,
      crm: incompleteCount,
    }
  }, [bookings])

  // Quick keyboard shortcut: press 'N' outside inputs to create a new booking
  useEffect(() => {
    const onKeyDown = (e) => {
      if (
        !session ||
        bookingModal.isOpen ||
        confirmCardBooking ||
        accountingDocBooking
      ) {
        return
      }
      const tag = (e.target?.tagName || '').toLowerCase()
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.target?.isContentEditable) {
        return
      }
      if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault()
        setBookingModal({
          isOpen: true,
          booking: null,
          defaultDate: new Date().toISOString().slice(0, 10),
          defaultCustomerId: null,
        })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [session, bookingModal.isOpen, confirmCardBooking, accountingDocBooking])

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white gap-2">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        <span className="text-sm">กำลังโหลดระบบ...</span>
      </div>
    )
  }

  if (!session) {
    return <AuthView />
  }

  return (
    <>
      <Layout
        activeTab={activeTab}
        onTabChange={handleTabChange}
        onNewBooking={() =>
          setBookingModal({
            isOpen: true,
            booking: null,
            defaultDate: new Date().toISOString().slice(0, 10),
            defaultCustomerId: null,
          })
        }
        onLogout={handleLogout}
        userEmail={session.user.email}
        studioName={settings?.studio_name}
        navBadges={navBadges}
      >
        {dataLoading && bookings.length === 0 ? (
          <div className="py-24 flex flex-col items-center justify-center gap-2 text-slate-500 text-sm">
            <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
            <span>กำลังโหลดข้อมูลสตูดิโอ...</span>
          </div>
        ) : (
          <ErrorBoundary key={activeTab}>
            <div className="animate-fade-up">
            {(activeTab === 'calendar' || activeTab === 'kanban') && (
              <UrgentAlertsBanner
                bookings={bookings}
                installments={installments}
                hideDeposit={activeTab === 'calendar'}
                onSelectBooking={(b) =>
                  setBookingModal({
                    isOpen: true,
                    booking: b,
                    defaultDate: null,
                    defaultCustomerId: null,
                  })
                }
              />
            )}

            {activeTab === 'calendar' && (
              <CalendarModule
                bookings={bookings}
                customers={customers}
                installments={installments}
                onSelectBooking={(b) =>
                  setBookingModal({
                    isOpen: true,
                    booking: b,
                    defaultDate: null,
                    defaultCustomerId: null,
                  })
                }
                onNewBookingAtDate={(dateStr) =>
                  setBookingModal({
                    isOpen: true,
                    booking: null,
                    defaultDate: dateStr,
                    defaultCustomerId: null,
                  })
                }
              />
            )}

            {activeTab === 'kanban' && (
              <KanbanModule
                bookings={bookings}
                customers={customers}
                installments={installments}
                onSelectBooking={(b) =>
                  setBookingModal({
                    isOpen: true,
                    booking: b,
                    defaultDate: null,
                    defaultCustomerId: null,
                  })
                }
                onStatusChange={handleStatusChange}
              />
            )}

            <Suspense fallback={<ModuleLoader />}>
              {activeTab === 'finance' && (
                <FinanceModule
                  bookings={bookings}
                  customers={customers}
                  installments={installments}
                  expenses={expenses}
                  settings={settings}
                  onToggle50Tawi={handleToggle50Tawi}
                  onSelectBooking={(b) =>
                    setBookingModal({
                      isOpen: true,
                      booking: b,
                      defaultDate: null,
                      defaultCustomerId: null,
                    })
                  }
                />
              )}

              {activeTab === 'crm' && (
                <CrmListModule
                  bookings={bookings}
                  customers={customers}
                  installments={installments}
                  expenses={expenses}
                  onSelectBooking={(b) =>
                    setBookingModal({
                      isOpen: true,
                      booking: b,
                      defaultDate: null,
                      defaultCustomerId: null,
                    })
                  }
                  onNewBookingForCustomer={(custId) =>
                    setBookingModal({
                      isOpen: true,
                      booking: null,
                      defaultDate: new Date().toISOString().slice(0, 10),
                      defaultCustomerId: custId,
                    })
                  }
                  onOpenConfirmationCard={(b) => setConfirmCardBooking(b)}
                  onOpenAccountingDoc={(b) => setAccountingDocBooking(b)}
                  onSaveCustomer={handleSaveCustomer}
                />
              )}

              {activeTab === 'settings' && (
                <SettingsModule
                  settings={settings}
                  customers={customers}
                  bookings={bookings}
                  installments={installments}
                  expenses={expenses}
                  onSaveSettings={handleSaveSettings}
                  onImportJsonBackup={handleImportJsonBackup}
                />
              )}
            </Suspense>
            </div>
          </ErrorBoundary>
        )}
      </Layout>

      {/* Booking Form Modal */}
      <BookingFormModal
        isOpen={bookingModal.isOpen}
        onClose={() =>
          setBookingModal({
            isOpen: false,
            booking: null,
            defaultDate: null,
            defaultCustomerId: null,
          })
        }
        booking={bookingModal.booking}
        defaultDate={bookingModal.defaultDate}
        defaultCustomerId={bookingModal.defaultCustomerId}
        existingBookings={bookings}
        customers={customers}
        bookingInstallments={
          bookingModal.booking
            ? installments.filter((i) => i.booking_id === bookingModal.booking.id)
            : []
        }
        bookingExpenses={
          bookingModal.booking
            ? expenses.filter((e) => e.booking_id === bookingModal.booking.id)
            : []
        }
        settings={settings}
        onSave={handleSaveBooking}
        onDelete={handleDeleteBooking}
        onQuickCreateCustomer={handleSaveCustomer}
        onSaveQuickPackage={handleSaveQuickPackage}
        onOpenConfirmationCard={(b) => setConfirmCardBooking(b)}
        onOpenAccountingDoc={(b) => setAccountingDocBooking(b)}
      />

      <Suspense fallback={null}>
        {/* Confirmation Card (1080x1350 JPEG) */}
        {confirmCardBooking && (
          <ConfirmationCardModal
            booking={confirmCardBooking}
            customer={customerMap[confirmCardBooking.customer_id]}
            installments={installments}
            settings={settings}
            onClose={() => setConfirmCardBooking(null)}
          />
        )}

        {/* Accounting Doc (A4 Print/PDF) */}
        {accountingDocBooking && (
          <AccountingDocModal
            booking={accountingDocBooking}
            customer={customerMap[accountingDocBooking.customer_id]}
            installments={installments}
            settings={settings}
            onClose={() => setAccountingDocBooking(null)}
          />
        )}
      </Suspense>

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </>
  )
}
