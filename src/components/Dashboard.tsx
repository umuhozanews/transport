import { useState, useEffect } from 'react'
import {
  Radio, Ticket, Settings2, BarChart2, ArrowLeft,
  MapPin, BusFront, Users, ScrollText, ChevronRight,
  CalendarCheck, TrendingUp, UserCheck, Wrench,
} from 'lucide-react'
import { useApp } from '../store/AppContext'
import { api } from '../api/client'
import { useAuth } from '../store/AuthContext'
import type { Ticket as TicketType } from '../types'

// ─────────────────────────────────────────────────────────────────────────────
// Admin block hub (unchanged)
// ─────────────────────────────────────────────────────────────────────────────

const HOME_BLOCKS = [
  { id: 'live-tracking', label: 'Live Tracking', sub: 'Real-time positions', icon: Radio,     bg: '#2563EB' },
  { id: 'ticketing',     label: 'Ticketing',     sub: 'Book & manage',       icon: Ticket,    bg: '#16A34A' },
  { id: 'fleet',         label: 'Fleet',         sub: 'Routes, buses, drivers', icon: Settings2, bg: '#EA580C' },
  { id: 'analytics',     label: 'Analytics',     sub: 'Reports & audit',     icon: BarChart2, bg: '#7C3AED' },
]
const FLEET_BLOCKS = [
  { id: 'route-map',   label: 'Route Map',   sub: 'Manage routes',  icon: MapPin,   bg: '#0891B2' },
  { id: 'bus-profile', label: 'Bus Profile', sub: 'Fleet vehicles', icon: BusFront, bg: '#D97706' },
  { id: 'bus-captain', label: 'Drivers',     sub: 'Assignments',    icon: Users,    bg: '#0F766E' },
]
const ANALYTICS_BLOCKS = [
  { id: 'reports', label: 'Reports',   sub: 'Revenue & performance', icon: BarChart2,  bg: '#B45309' },
  { id: 'audit',   label: 'Audit Log', sub: 'Full activity trail',   icon: ScrollText, bg: '#475569' },
]

type View = 'home' | 'fleet' | 'analytics'

function BlockGrid({ blocks, onNavigate }: {
  blocks: { id: string; label: string; sub: string; icon: React.ElementType; bg: string }[]
  onNavigate?: (id: string) => void
}) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
      {blocks.map(b => {
        const Icon = b.icon
        return (
          <button key={b.id} onClick={() => onNavigate?.(b.id)}
            className="flex flex-col items-center justify-center gap-3 rounded-2xl p-5 md:p-7 text-center transition hover:opacity-90 active:scale-95"
            style={{ background: b.bg }}
          >
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: 'rgba(255,255,255,0.18)' }}>
              <Icon size={24} className="text-white"/>
            </div>
            <div>
              <p className="text-sm font-bold text-white leading-tight">{b.label}</p>
              <p className="text-[11px] mt-0.5" style={{ color: 'rgba(255,255,255,0.72)' }}>{b.sub}</p>
            </div>
          </button>
        )
      })}
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Station Worker (Agent) Dashboard
// ─────────────────────────────────────────────────────────────────────────────

function AgentDashboard({ onNavigate }: { onNavigate?: (id: string) => void }) {
  const { user } = useAuth()
  const { routes, buses } = useApp()
  const [ticketsToday, setTicketsToday] = useState<number | null>(null)
  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    api.getTickets({ date: today })
      .then(list => setTicketsToday(list.length))
      .catch(() => setTicketsToday(0))
  }, [today])

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const initials = user?.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() ?? '??'

  const activeBuses  = buses.filter(b => b.status === 'Active' || b.status === 'In Service')
  const activeRoutes = routes.filter(r => r.status === 'Active')

  return (
    <div className="space-y-3 pb-6">

      {/* Identity card */}
      <div className="bg-white rounded-2xl p-4 flex items-center gap-3 shadow-sm">
        <div className="w-11 h-11 rounded-full bg-blue-100 flex items-center justify-center text-sm font-extrabold text-blue-600 flex-shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-400 leading-none mb-0.5">{greeting}</p>
          <p className="text-base font-extrabold text-gray-900 leading-tight truncate">{user?.name}</p>
          <p className="text-xs text-gray-400 truncate leading-tight mt-0.5">{user?.title}</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs font-semibold bg-green-50 text-green-700 px-2.5 py-1 rounded-full flex-shrink-0 border border-green-100">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"/>
          On Duty
        </span>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onNavigate?.('ticketing')}
          className="flex flex-col items-center gap-2.5 bg-blue-600 rounded-2xl p-4 text-white hover:bg-blue-700 active:scale-95 transition text-center">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Ticket size={20}/>
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">New Ticket</p>
            <p className="text-xs opacity-70">Search & book</p>
          </div>
        </button>
        <button onClick={() => onNavigate?.('ticketing')}
          className="flex flex-col items-center gap-2.5 bg-emerald-600 rounded-2xl p-4 text-white hover:bg-emerald-700 active:scale-95 transition text-center">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <CalendarCheck size={20}/>
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">Reservations</p>
            <p className="text-xs opacity-70">Manage bookings</p>
          </div>
        </button>
      </div>

      {/* Stats — real data only */}
      <div className="grid grid-cols-3 gap-2">
        <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
          <p className="text-xl font-extrabold text-blue-600">
            {ticketsToday === null ? <span className="text-gray-200">—</span> : ticketsToday}
          </p>
          <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Tickets Today</p>
        </div>
        <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
          <p className="text-xl font-extrabold text-emerald-600">{activeBuses.length}</p>
          <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Active Buses</p>
        </div>
        <div className="bg-white rounded-2xl p-3 text-center shadow-sm">
          <p className="text-xl font-extrabold text-amber-600">{activeRoutes.length}</p>
          <p className="text-[10px] text-gray-400 mt-0.5 font-medium">Open Routes</p>
        </div>
      </div>

      {/* Live fleet list */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-50">
          <p className="text-sm font-bold text-gray-800">Fleet Status</p>
          <button onClick={() => onNavigate?.('live-tracking')}
            className="flex items-center gap-0.5 text-xs font-semibold text-blue-600">
            Live map <ChevronRight size={12}/>
          </button>
        </div>
        {activeBuses.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-8">No active buses</p>
        ) : (
          <div className="divide-y divide-gray-50">
            {activeBuses.slice(0, 6).map(bus => (
              <div key={bus.id} className="flex items-center gap-3 px-4 py-3">
                <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center flex-shrink-0">
                  <BusFront size={15} className="text-slate-500"/>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-gray-900 leading-tight">{bus.regNumber}</p>
                  <p className="text-xs text-gray-400 truncate">
                    {bus.route !== '—' ? `Route ${bus.route}` : 'Unassigned'}
                    {bus.captain !== '—' ? ` · ${bus.captain.split(' ')[0]}` : ''}
                  </p>
                </div>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0 ${
                  bus.status === 'In Service' ? 'bg-blue-50 text-blue-700' : 'bg-green-50 text-green-700'
                }`}>
                  {bus.status === 'In Service' ? 'On Route' : 'Active'}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Driver (Captain) Dashboard
// ─────────────────────────────────────────────────────────────────────────────

function CaptainDashboard({ onNavigate }: { onNavigate?: (id: string) => void }) {
  const { user } = useAuth()
  const { buses, routes, captains } = useApp()

  const captainRecord = captains.find(c =>
    c.name === user?.captainName || c.name === user?.name
  )
  const myBus = captainRecord
    ? buses.find(b => b.captain === captainRecord.name)
    : null
  const myRoute = myBus?.route && myBus.route !== '—'
    ? routes.find(r => r.number === myBus.route)
    : null

  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const initials = user?.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase() ?? '??'
  const isOnDuty = captainRecord?.status === 'On Duty'

  return (
    <div className="space-y-3 pb-6">

      {/* Identity */}
      <div className="bg-white rounded-2xl p-4 flex items-center gap-3 shadow-sm">
        <div className="w-11 h-11 rounded-full bg-orange-100 flex items-center justify-center text-sm font-extrabold text-orange-600 flex-shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-xs text-gray-400 leading-none mb-0.5">{greeting}</p>
          <p className="text-base font-extrabold text-gray-900 leading-tight truncate">{user?.name}</p>
          <p className="text-xs text-gray-400 leading-tight mt-0.5">Driver</p>
        </div>
        <span className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full flex-shrink-0 border ${
          isOnDuty
            ? 'bg-green-50 text-green-700 border-green-100'
            : 'bg-gray-50 text-gray-500 border-gray-100'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isOnDuty ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`}/>
          {captainRecord?.status ?? 'Off Duty'}
        </span>
      </div>

      {/* My Bus */}
      {myBus ? (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <BusFront size={15} className="text-orange-500 flex-shrink-0"/>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">My Bus</p>
            <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${
              myBus.status === 'Active'     ? 'bg-green-50 text-green-700' :
              myBus.status === 'In Service' ? 'bg-blue-50 text-blue-700'  :
              'bg-gray-100 text-gray-500'
            }`}>{myBus.status}</span>
          </div>
          <p className="text-2xl font-extrabold text-gray-900 leading-none">{myBus.regNumber}</p>
          <p className="text-sm text-gray-400 mt-0.5">{myBus.model}</p>
          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="rounded-xl bg-orange-50 p-2.5 text-center">
              <p className="text-base font-extrabold text-orange-700">{myBus.capacity}</p>
              <p className="text-[10px] text-gray-500">Seats</p>
            </div>
            <div className="rounded-xl bg-blue-50 p-2.5 text-center">
              <p className="text-base font-extrabold text-blue-700">{(myBus.totalKm / 1000).toFixed(0)}k</p>
              <p className="text-[10px] text-gray-500">km</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-2.5 text-center">
              <p className="text-xs font-bold text-slate-700 leading-tight pt-0.5 truncate">{myBus.type.split(' ')[0]}</p>
              <p className="text-[10px] text-gray-500">Type</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-6 shadow-sm text-center">
          <div className="w-12 h-12 rounded-2xl bg-gray-50 flex items-center justify-center mx-auto mb-2">
            <BusFront size={22} className="text-gray-200"/>
          </div>
          <p className="text-sm font-semibold text-gray-500">No bus assigned</p>
          <p className="text-xs text-gray-400 mt-1">Contact your manager</p>
        </div>
      )}

      {/* My Route */}
      {myRoute ? (
        <div className="bg-white rounded-2xl p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <MapPin size={15} className="text-blue-500 flex-shrink-0"/>
            <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">Route {myRoute.number}</p>
            <span className={`ml-auto text-[10px] font-bold px-2 py-0.5 rounded-full ${
              myRoute.status === 'Active' ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'
            }`}>{myRoute.status}</span>
          </div>

          {/* From → To */}
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-gray-400 font-medium">FROM</p>
              <p className="text-base font-extrabold text-gray-900 truncate">{myRoute.from}</p>
            </div>
            <div className="flex items-center gap-1 px-1 flex-shrink-0">
              <div className="w-2 h-2 rounded-full bg-blue-500"/>
              <div className="w-8 h-px bg-gray-200"/>
              <div className="w-2 h-2 rounded-full border-2 border-blue-300"/>
            </div>
            <div className="min-w-0 flex-1 text-right">
              <p className="text-[10px] text-gray-400 font-medium">TO</p>
              <p className="text-base font-extrabold text-gray-900 truncate">{myRoute.to}</p>
            </div>
          </div>

          {/* Route stats */}
          <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-gray-50">
            <div className="text-center">
              <p className="text-sm font-bold text-gray-700">{myRoute.distance} km</p>
              <p className="text-[10px] text-gray-400">Distance</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-emerald-600">RWF {myRoute.fare.toLocaleString()}</p>
              <p className="text-[10px] text-gray-400">Fare</p>
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-gray-700">{myRoute.stops}</p>
              <p className="text-[10px] text-gray-400">Stops</p>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl p-4 shadow-sm flex items-center gap-3">
          <MapPin size={18} className="text-gray-200 flex-shrink-0"/>
          <div>
            <p className="text-sm font-semibold text-gray-500">No route assigned</p>
            <p className="text-xs text-gray-400">Route appears once bus is assigned</p>
          </div>
        </div>
      )}

      {/* Quick actions */}
      <div className="grid grid-cols-2 gap-3">
        <button onClick={() => onNavigate?.('live-tracking')}
          className="flex flex-col items-center gap-2.5 bg-blue-600 rounded-2xl p-4 text-white hover:bg-blue-700 active:scale-95 transition text-center">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <Radio size={20}/>
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">Live Track</p>
            <p className="text-xs opacity-70">Bus position</p>
          </div>
        </button>
        <button onClick={() => onNavigate?.('ticketing')}
          className="flex flex-col items-center gap-2.5 bg-emerald-600 rounded-2xl p-4 text-white hover:bg-emerald-700 active:scale-95 transition text-center">
          <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center">
            <TrendingUp size={20}/>
          </div>
          <div>
            <p className="text-sm font-bold leading-tight">Passengers</p>
            <p className="text-xs opacity-70">Today's tickets</p>
          </div>
        </button>
      </div>

    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Dashboard — routes by role
// ─────────────────────────────────────────────────────────────────────────────

export default function Dashboard({ onNavigate }: { onNavigate?: (id: string) => void }) {
  const { user } = useAuth()
  const { routes, buses, attendance } = useApp()
  const [view, setView] = useState<View>('home')
  const [ticketsToday, setTicketsToday] = useState<TicketType[]>([])

  const today = new Date().toISOString().slice(0, 10)

  useEffect(() => {
    if (user?.role === 'admin') {
      api.getTickets({ date: today })
        .then(setTicketsToday)
        .catch(() => setTicketsToday([]))
    }
  }, [today, user?.role])

  if (user?.role === 'agent')   return <AgentDashboard   onNavigate={onNavigate}/>
  if (user?.role === 'captain') return <CaptainDashboard onNavigate={onNavigate}/>

  // ── Manager / Admin ───────────────────────────────────────────────────────
  const activeRoutes  = routes.filter(r => r.status === 'Active').length
  const activeBuses   = buses.filter(b => b.status === 'Active' || b.status === 'In Service').length
  const inGarage      = buses.filter(b => b.status === 'Maintenance').length
  const presentToday  = attendance.filter(a => a.status === 'Present' || a.status === 'Late').length

  return (
    <div className="flex flex-col gap-4 pb-6">

      {view === 'home' && (
        <>
          {/* Today's Operations */}
          <div>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Today's Operations</p>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[
                { label: 'Drivers In',     value: presentToday,  icon: UserCheck, color: 'text-green-600',  bg: 'bg-green-50'  },
                { label: 'Buses Active',   value: activeBuses,   icon: BusFront,  color: 'text-blue-600',   bg: 'bg-blue-50'   },
                { label: 'In Garage',      value: inGarage,      icon: Wrench,    color: 'text-amber-600',  bg: 'bg-amber-50'  },
                { label: 'Tickets Today',  value: ticketsToday.length, icon: Ticket,    color: 'text-purple-600', bg: 'bg-purple-50' },
              ].map(s => {
                const Icon = s.icon
                return (
                  <div key={s.label} className="bg-white rounded-2xl p-3 shadow-sm flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl ${s.bg} flex items-center justify-center flex-shrink-0`}>
                      <Icon size={16} className={s.color}/>
                    </div>
                    <div className="min-w-0">
                      <p className={`text-xl font-extrabold ${s.color} leading-none`}>{s.value}</p>
                      <p className="text-[10px] text-gray-400 font-medium mt-0.5 leading-tight">{s.label}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Quick nav */}
          <BlockGrid
            blocks={HOME_BLOCKS}
            onNavigate={id =>
              id === 'fleet'     ? setView('fleet') :
              id === 'analytics' ? setView('analytics') :
              onNavigate?.(id)
            }
          />

          {/* Recent Tickets */}
          {ticketsToday.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
              <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-50">
                <p className="text-sm font-bold text-gray-800">Recent Tickets Today</p>
                <button onClick={() => onNavigate?.('ticketing')}
                  className="flex items-center gap-0.5 text-xs font-semibold text-blue-600">
                  View all <ChevronRight size={12}/>
                </button>
              </div>
              <div className="divide-y divide-gray-50">
                {ticketsToday.slice(-6).reverse().map(ticket => (
                  <div key={ticket.id} className="flex items-center gap-3 px-4 py-2.5">
                    <div className="w-7 h-7 rounded-lg bg-purple-50 flex items-center justify-center flex-shrink-0">
                      <Ticket size={12} className="text-purple-500"/>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-gray-900 truncate">{ticket.passengerName}</p>
                      <p className="text-[10px] text-gray-400 truncate">
                        {ticket.fromCity} → {ticket.toCity} · {ticket.departureTime}
                      </p>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-xs font-bold text-gray-700">RWF {ticket.totalAmount.toLocaleString()}</p>
                      <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${
                        ticket.status === 'Confirmed' ? 'bg-green-50 text-green-700' :
                        ticket.status === 'Reserved'  ? 'bg-blue-50 text-blue-700' :
                        'bg-gray-50 text-gray-500'
                      }`}>{ticket.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Active routes summary */}
          <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-gray-50">
              <p className="text-sm font-bold text-gray-800">Active Routes</p>
              <span className="text-xs font-bold text-gray-400">{activeRoutes} running</span>
            </div>
            <div className="divide-y divide-gray-50">
              {routes.filter(r => r.status === 'Active').slice(0, 5).map(r => (
                <div key={r.id} className="flex items-center gap-3 px-4 py-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center flex-shrink-0">
                    <MapPin size={12} className="text-blue-500"/>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-bold text-gray-900">{r.from} → {r.to}</p>
                    <p className="text-[10px] text-gray-400">Route {r.number} · {r.distance} km</p>
                  </div>
                  <p className="text-xs font-bold text-emerald-600 flex-shrink-0">
                    RWF {r.fare.toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {view === 'fleet' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setView('home')}
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-red-50 text-red-500 flex-shrink-0">
              <ArrowLeft size={16}/>
            </button>
            <h2 className="text-lg font-extrabold text-gray-900">Fleet Management</h2>
          </div>
          <BlockGrid blocks={FLEET_BLOCKS} onNavigate={onNavigate}/>
        </div>
      )}

      {view === 'analytics' && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <button onClick={() => setView('home')}
              className="w-9 h-9 rounded-xl flex items-center justify-center bg-red-50 text-red-500 flex-shrink-0">
              <ArrowLeft size={16}/>
            </button>
            <h2 className="text-lg font-extrabold text-gray-900">Analytics</h2>
          </div>
          <BlockGrid blocks={ANALYTICS_BLOCKS} onNavigate={onNavigate}/>
        </div>
      )}

    </div>
  )
}
