import {
  Calendar,
  Kanban,
  Wallet,
  Users,
  Settings,
  Plus,
  LogOut,
  Camera,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'calendar', label: 'ปฏิทินคิวงาน', shortLabel: 'ปฏิทิน', icon: Calendar },
  { id: 'kanban', label: 'กระดานงาน', shortLabel: 'บอร์ด', icon: Kanban },
  { id: 'finance', label: 'การเงิน & ภาษี', shortLabel: 'การเงิน', icon: Wallet },
  { id: 'crm', label: 'รายการ & ลูกค้า', shortLabel: 'ลูกค้า', icon: Users },
  { id: 'settings', label: 'ตั้งค่า & สำรอง', shortLabel: 'ตั้งค่า', icon: Settings },
]

export default function Layout({
  activeTab,
  onTabChange,
  onNewBooking,
  onLogout,
  userEmail,
  studioName,
  navBadges = {},
  children,
}) {
  const avatarInitial = (studioName || userEmail || 'P')
    .trim()
    .charAt(0)
    .toUpperCase()

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-950 text-slate-100 border-r border-slate-800/80 z-30 shadow-xl shadow-slate-950/10">
        {/* Brand */}
        <div className="p-5 border-b border-slate-800/80 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center shrink-0 shadow-lg shadow-amber-500/20">
            <Camera className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm truncate text-white">
              {studioName || 'Photo Booking Pro'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              Booking • Crew • Finance
            </p>
          </div>
        </div>

        {/* Primary CTA */}
        <div className="p-4">
          <button
            type="button"
            onClick={onNewBooking}
            className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 active:scale-[0.98] text-slate-950 font-semibold text-sm flex items-center justify-between shadow-lg shadow-amber-500/20 transition cursor-pointer"
            title="กดปุ่ม N บนคีย์บอร์ดเพื่อเปิดหน้าลงคิวงานใหม่ได้ทันที"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>ลงคิวงานใหม่</span>
            </span>
            <kbd className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-950/15 text-slate-950/80">
              N
            </kbd>
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            const badge = navBadges[item.id] || 0
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`relative w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-slate-800/90 text-amber-400 shadow-inner'
                    : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
                }`}
              >
                {active && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-amber-400" />
                )}
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-amber-400' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </span>
                {badge > 0 && (
                  <span
                    className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums shrink-0 ${
                      active
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Footer / User Profile */}
        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <div className="flex items-center gap-2.5 px-1">
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 text-amber-400 flex items-center justify-center text-xs font-bold shrink-0">
              {avatarInitial}
            </div>
            <div className="min-w-0">
              <p className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold">
                บัญชีผู้ใช้
              </p>
              <p className="text-xs text-slate-200 truncate">{userEmail}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-400 bg-slate-900/60 hover:bg-rose-500/10 hover:text-rose-400 border border-slate-800 hover:border-rose-500/20 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-slate-950/95 backdrop-blur-md text-white px-4 py-3 flex items-center justify-between border-b border-slate-800/80 shadow-sm">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-400 to-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Camera className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-sm truncate">
            {studioName || 'Photo Booking Pro'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onNewBooking}
            className="px-3 py-1.5 rounded-lg bg-amber-500 active:scale-95 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer shadow-sm"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            <span>ลงคิว</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            title="ออกจากระบบ"
            className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-24 lg:pb-10 min-w-0">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/90 backdrop-blur-lg border-t border-slate-200/80 flex items-center justify-around px-1 pt-1.5 pb-safe shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          const badge = navBadges[item.id] || 0
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`relative flex flex-col items-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium transition cursor-pointer ${
                active
                  ? 'text-amber-600'
                  : 'text-slate-500 active:text-slate-800'
              }`}
            >
              {active && (
                <span className="absolute -top-1.5 w-6 h-0.5 rounded-full bg-amber-500" />
              )}
              <div className="relative">
                <Icon className={`w-5 h-5 ${active ? 'stroke-[2.25]' : ''}`} />
                {badge > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[14px] h-[14px] px-1 rounded-full bg-amber-500 text-slate-950 text-[9px] font-bold flex items-center justify-center tabular-nums">
                    {badge > 9 ? '9+' : badge}
                  </span>
                )}
              </div>
              <span className={active ? 'font-semibold' : ''}>
                {item.shortLabel}
              </span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
