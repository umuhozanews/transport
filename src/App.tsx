import { useState, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useAuth, can } from './store/AuthContext'
import { useApp } from './store/AppContext'
import LoginPage from './pages/LoginPage'
import Sidebar from './components/Sidebar'
import Dashboard from './components/Dashboard'
import Reports from './pages/Reports'
import AuditLog from './pages/AuditLog'
import RouteMap from './pages/RouteMap'
import BusProfile from './pages/BusProfile'
import BusCaptain from './pages/BusCaptain'
import LiveTracking from './pages/LiveTracking'
import TicketingPage from './pages/TicketingPage'
import Attendance from './pages/Attendance'
import Modal from './components/shared/Modal'
import Avatar from './components/shared/Avatar'
import LanguageSwitcher from './components/LanguageSwitcher'
import { useRoleLabel } from './lib/i18nHelpers'
import { ROLE_BADGE_CLASS } from './lib/roles'
import { Menu, ShieldAlert, ArrowLeft, LogOut } from 'lucide-react'

const PAGE_KEYS: Record<string, string> = {
  dashboard:       'pages.dashboard',
  ticketing:       'pages.ticketing',
  'live-tracking': 'pages.liveTracking',
  attendance:      'pages.attendance',
  reports:         'pages.reports',
  audit:           'pages.audit',
  'route-map':     'pages.routeMap',
  'bus-profile':   'pages.busProfile',
  'bus-captain':   'pages.busCaptain',
}

function HorizonLogoMark() {
  return (
    <svg width="22" height="22" viewBox="0 0 36 36" fill="none">
      <path d="M4 28 L14 18 L22 18 L32 28 Z" fill="#ef4444" opacity="0.25"/>
      <rect x="3" y="17" width="30" height="2.5" rx="1.25" fill="#ef4444"/>
      <path d="M8 17 A10 10 0 0 1 28 17 Z" fill="#ef4444" opacity="0.8"/>
      <path d="M10 17 A8 8 0 0 1 26 17 Z" fill="#ff6b6b"/>
      <line x1="18" y1="5" x2="18" y2="8" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
      <line x1="10" y1="8" x2="12" y2="10" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
      <line x1="26" y1="8" x2="24" y2="10" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
      <line x1="6" y1="14" x2="9" y2="14" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
      <line x1="30" y1="14" x2="27" y2="14" stroke="#ef4444" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  )
}


function AccessDenied() {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col items-center justify-center h-64 text-gray-400">
      <ShieldAlert size={48} className="text-red-300 mb-4"/>
      <p className="text-lg font-bold text-gray-600">{t('auth.accessDenied')}</p>
      <p className="text-sm mt-1">{t('auth.noPermission')}</p>
    </div>
  )
}

function PageContent({ active, onNavigate }: { active: string; onNavigate?: (id: string) => void }) {
  const { user } = useAuth()
  if (!user) return null
  const role = user.role
  switch (active) {
    case 'dashboard':     return <Dashboard onNavigate={onNavigate} />
    case 'ticketing':     return <TicketingPage />
    case 'live-tracking': return <LiveTracking />
    case 'attendance':    return can.seeAttendance(role) ? <Attendance /> : <AccessDenied />
    case 'reports':       return can.seeReports(role)   ? <Reports />    : <AccessDenied />
    case 'audit':         return can.seeAuditLog(role)  ? <AuditLog />   : <AccessDenied />
    case 'route-map':     return can.seeSetup(role)     ? <RouteMap />   : <AccessDenied />
    case 'bus-profile':   return can.seeSetup(role)     ? <BusProfile /> : <AccessDenied />
    case 'bus-captain':   return can.seeSetup(role)     ? <BusCaptain /> : <AccessDenied />
    default:              return <Dashboard onNavigate={onNavigate} />
  }
}

// ── Admin avatar dropdown ──────────────────────────────────────────────────
function AdminMenu({ name, email, onLogout }: { name: string; email: string; onLogout: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const handler = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(v => !v)} className="flex items-center bg-white rounded-full p-1 hover:bg-gray-50 transition shadow-sm">
        <Avatar name={name} size="sm" />
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-2 bg-white rounded-2xl shadow-lg border border-gray-100 py-1 z-50 min-w-[180px]">
          <div className="px-4 py-2 border-b border-gray-50 mb-1">
            <p className="text-xs text-gray-400">Signed in as</p>
            <p className="text-xs font-semibold text-gray-700 truncate">{email}</p>
          </div>
          <button onClick={() => { setOpen(false); onLogout() }}
            className="w-full flex items-center gap-2 text-left px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition">
            <LogOut size={14}/> Sign out
          </button>
        </div>
      )}
    </div>
  )
}

export default function App() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const { loading, error } = useApp()
  const roleLabel = useRoleLabel(user?.role ?? 'agent')
  const [active, setActive]           = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutModal, setLogoutModal] = useState(false)

  if (!user) return <LoginPage />

  const isAdmin = user.role === 'admin'

  // ── ADMIN: full-width block hub layout (no sidebar) ──────────────────────
  if (isAdmin) {
    return (
      <div className="flex h-[100dvh] flex-col overflow-hidden" style={{ background: 'var(--bg)' }}>

        {/* Minimal top header */}
        <header className="flex items-center justify-between gap-3 px-5 md:px-8 py-3 flex-shrink-0">
          <div className="flex items-center gap-3">
            {/* Back arrow on sub-pages */}
            {active !== 'dashboard' && (
              <button
                onClick={() => setActive('dashboard')}
                className="w-9 h-9 rounded-full bg-white flex items-center justify-center hover:bg-gray-50 shadow-sm transition"
              >
                <ArrowLeft size={16} className="text-gray-600"/>
              </button>
            )}
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
                <HorizonLogoMark />
              </div>
              <div>
                <span className="font-extrabold text-xl text-red-500 tracking-tight leading-tight">HORIZON</span>
                <span className="font-extrabold text-xl text-gray-800 tracking-tight leading-tight ml-1.5">EXPRESS</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <AdminMenu name={user.name} email={user.email} onLogout={() => setLogoutModal(true)} />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto px-5 md:px-8 py-4">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-red-200 border-t-red-500 rounded-full animate-spin"/>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-700 text-sm">{error}</div>
          ) : (
            <PageContent active={active} onNavigate={setActive} />
          )}
        </main>

        <footer className="text-center py-2 text-[10px] text-gray-400 flex-shrink-0">
          {t('footer.text')}
        </footer>

        {/* Logout modal */}
        {logoutModal && (
          <Modal title={t('auth.confirmLogout')} onClose={() => setLogoutModal(false)}
            footer={<>
              <button onClick={() => setLogoutModal(false)} className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">{t('common.cancel')}</button>
              <button onClick={async () => { await logout(); setLogoutModal(false) }} className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700">{t('common.logout')}</button>
            </>}>
            <p className="text-sm text-gray-600">{t('auth.logoutQuestion', { name: user.name })}<br/><span className="text-gray-400 text-xs">{t('auth.logoutNote')}</span></p>
          </Modal>
        )}
      </div>
    )
  }

  // ── NON-ADMIN: sidebar layout ─────────────────────────────────────────────
  return (
    <div className="flex h-[100dvh] p-2 md:p-3 gap-2 md:gap-3 overflow-hidden relative" style={{ background: 'var(--bg)' }}>
      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 md:hidden" onClick={() => setSidebarOpen(false)}/>
      )}

      <Sidebar
        active={active}
        onNavigate={id => { setActive(id); setSidebarOpen(false) }}
        onLogout={() => setLogoutModal(true)}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Only show header on sub-pages, not on dashboard (dashboard has its own greeting) */}
        {active !== 'dashboard' && (
          <header className="flex items-center justify-between gap-2 mb-2 md:mb-3">
            <div className="flex items-center gap-2">
              <button className="md:hidden p-2 bg-white rounded-xl text-gray-600 hover:bg-gray-50 shadow-sm transition" onClick={() => setSidebarOpen(true)}>
                <Menu size={18}/>
              </button>
              <button onClick={() => setActive('dashboard')} className="p-2 bg-white rounded-xl text-gray-500 hover:bg-gray-50 shadow-sm transition hidden md:flex items-center justify-center">
                <ArrowLeft size={16}/>
              </button>
              <h1 className="text-base font-bold text-gray-800">{t(PAGE_KEYS[active] ?? 'pages.dashboard')}</h1>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSwitcher />
              <div className="flex items-center gap-2 bg-white rounded-2xl px-3 py-1.5 shadow-sm">
                <Avatar name={user.name} size="sm"/>
                <div className="hidden sm:block">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-bold text-gray-800 leading-tight">{user.name}</span>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${ROLE_BADGE_CLASS[user.role]}`}>{roleLabel}</span>
                  </div>
                </div>
              </div>
            </div>
          </header>
        )}
        {active === 'dashboard' && (
          <div className="flex items-center justify-between gap-2 mb-2 md:hidden">
            <button className="p-2 bg-white rounded-xl text-gray-600 hover:bg-gray-50 shadow-sm transition" onClick={() => setSidebarOpen(true)}>
              <Menu size={18}/>
            </button>
            <LanguageSwitcher />
          </div>
        )}

        <main className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-2 border-red-200 border-t-red-500 rounded-full animate-spin"/>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-red-700 text-sm">{error}</div>
          ) : (
            <PageContent active={active} onNavigate={setActive} />
          )}
        </main>

        <footer className="text-center py-1.5 text-[10px] text-gray-400">{t('footer.text')}</footer>
      </div>

      {logoutModal && (
        <Modal title={t('auth.confirmLogout')} onClose={() => setLogoutModal(false)}
          footer={<>
            <button onClick={() => setLogoutModal(false)} className="px-4 py-2 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">{t('common.cancel')}</button>
            <button onClick={async () => { await logout(); setLogoutModal(false) }} className="px-4 py-2 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700">{t('common.logout')}</button>
          </>}>
          <p className="text-sm text-gray-600">{t('auth.logoutQuestion', { name: user.name })}<br/><span className="text-gray-400 text-xs">{t('auth.logoutNote')}</span></p>
        </Modal>
      )}
    </div>
  )
}
