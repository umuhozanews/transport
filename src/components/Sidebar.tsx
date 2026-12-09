import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  LayoutDashboard, BarChart2, ScrollText,
  Settings, LogOut, ChevronDown, ChevronRight, Radio, Ticket, X, UserCheck,
} from 'lucide-react'
import { useAuth, can } from '../store/AuthContext'
import { useRoleLabel } from '../lib/i18nHelpers'

function HorizonLogo() {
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

interface NavItem {
  id: string
  labelKey: string
  icon: React.ReactNode
  children?: { id: string; labelKey: string }[]
}

interface SidebarProps {
  active: string
  onNavigate: (id: string) => void
  onLogout: () => void
  isOpen?: boolean
  onClose?: () => void
}

export default function Sidebar({ active, onNavigate, onLogout, isOpen, onClose }: SidebarProps) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const roleLabel = useRoleLabel(user?.role ?? 'agent')
  const [setupOpen, setSetupOpen] = useState(true)
  const role = user?.role ?? 'agent'

  const navItems: NavItem[] = [
    { id: 'dashboard',    labelKey: 'nav.operations',   icon: <LayoutDashboard size={16}/> },
    { id: 'ticketing',    labelKey: 'nav.ticketing',    icon: <Ticket size={16}/> },
    { id: 'live-tracking',labelKey: 'nav.liveTracking', icon: <Radio size={16}/> },
    ...(can.seeAttendance(role) ? [{ id: 'attendance', labelKey: 'nav.attendance', icon: <UserCheck size={16}/> }] : []),
    ...(can.seeReports(role)   ? [{ id: 'reports',    labelKey: 'nav.reports',    icon: <BarChart2 size={16}/> }] : []),
    ...(can.seeAuditLog(role)  ? [{ id: 'audit',      labelKey: 'nav.audit',      icon: <ScrollText size={16}/> }] : []),
    ...(can.seeSetup(role) ? [{
      id: 'setup', labelKey: 'nav.setup', icon: <Settings size={16}/>,
      children: [
        { id: 'route-map',   labelKey: 'nav.routeMap' },
        { id: 'bus-profile', labelKey: 'nav.busProfile' },
        { id: 'bus-captain', labelKey: 'nav.drivers' },
      ],
    }] : []),
  ]

  return (
    <aside className={`w-56 flex-shrink-0 bg-white rounded-3xl flex flex-col shadow-sm overflow-hidden
      fixed md:static top-2 left-2 z-50 transition-transform duration-300 ease-in-out
      h-[calc(100vh-16px)] md:h-full
      ${isOpen ? 'translate-x-0' : '-translate-x-[calc(100%+16px)] md:translate-x-0'}`}
    >
      {/* Logo & mobile close */}
      <div className="flex items-center justify-between px-5 pt-6 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-red-50 flex-shrink-0">
            <HorizonLogo />
          </div>
          <div>
            <div className="text-base font-extrabold text-red-500 tracking-tight leading-tight">HORIZON</div>
            <div className="text-[9px] font-bold text-gray-400 tracking-widest leading-tight">EXPRESS</div>
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="md:hidden p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <X size={18}/>
          </button>
        )}
      </div>

      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-5 mb-2">Menu</p>

      <nav className="flex-1 px-3 space-y-0.5 overflow-y-auto">
        {navItems.map(item => {
          const isActive   = active === item.id
          const isSetupItem = item.id === 'setup'
          const hasChildren = !!item.children

          return (
            <div key={item.id}>
              <button
                onClick={() => { if (isSetupItem) setSetupOpen(o => !o); else onNavigate(item.id) }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-2xl transition-all text-sm font-medium
                  ${isActive ? '' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'}`}
                style={isActive ? { background: '#FEF2F2', color: '#ef4444' } : undefined}
              >
                <span className="flex items-center gap-3">{item.icon}{t(item.labelKey)}</span>
                {hasChildren
                  ? (setupOpen ? <ChevronDown size={14}/> : <ChevronRight size={14}/>)
                  : (isActive && <ChevronRight size={14}/>)
                }
              </button>

              {hasChildren && setupOpen && (
                <div className="mt-0.5 ml-4 space-y-0.5">
                  {item.children!.map(child => {
                    const childActive = active === child.id
                    return (
                      <button key={child.id} onClick={() => onNavigate(child.id)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm transition-all
                          ${childActive ? 'font-semibold' : 'text-gray-500 hover:text-gray-900 font-medium'}`}
                        style={childActive ? { color: '#ef4444' } : undefined}
                      >
                        <span className="w-1.5 h-1.5 rounded-full border border-current flex-shrink-0"/>
                        {t(child.labelKey)}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </nav>

      {/* User card */}
      {user && (
        <div className="mx-3 mb-3 mt-2 rounded-2xl p-3" style={{ background: '#FEF2F2', border: '1px solid #FECACA' }}>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-red-500 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
              {user.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-gray-900 truncate">{user.name.split(' ')[0]}</p>
              <p className="text-[10px] font-semibold mt-0.5" style={{ color: '#ef4444' }}>{roleLabel}</p>
            </div>
            <div className="w-2 h-2 rounded-full bg-green-400 flex-shrink-0" title="On Duty"/>
          </div>
        </div>
      )}

      {/* Logout */}
      <div className="border-t border-gray-100 px-3 py-3">
        <button onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl text-gray-500 hover:bg-red-50 hover:text-red-500 text-sm font-medium transition"
        >
          <LogOut size={16}/>{t('common.logout')}
        </button>
      </div>
    </aside>
  )
}
