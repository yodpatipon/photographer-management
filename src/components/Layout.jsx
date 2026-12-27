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
  children,
}) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-slate-900 text-slate-100 border-r border-slate-800 z-30">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Camera className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="font-display font-bold text-sm truncate">
              {studioName || 'Photo Booking Pro'}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              ปฏิทินคิวงานช่างภาพ Pro
            </p>
          </div>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={onNewBooking}
            className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>ลงคิวงานใหม่</span>
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const active = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-slate-800 text-amber-400'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            )
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-2">
            <p className="text-[11px] text-slate-400">บัญชีผู้ใช้</p>
            <p className="text-xs text-slate-200 truncate">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-red-400 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Header */}
      <header className="no-print lg:hidden sticky top-0 z-30 bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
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
            className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 font-semibold text-xs flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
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
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-8">
        <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">{children}</div>
      </main>

      {/* Mobile Bottom Navigation */}
      <nav className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 flex items-center justify-around px-1 py-1.5 shadow-lg">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const active = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[11px] font-medium transition cursor-pointer ${
                active ? 'text-amber-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.shortLabel}</span>
            </button>
          )
        })}
      </nav>
    </div>
  )
}
