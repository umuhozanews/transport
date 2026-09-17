import { useState, useEffect, useMemo } from 'react'
import {
  Ticket as TicketIcon,
  Search,
  Clock,
  ArrowUpDown,
  CheckCircle2,
  AlertCircle,
  Bus as BusIcon,
  DollarSign,
  TrendingUp,
} from 'lucide-react'
import { api } from '../api/client'
import type { Trip, Ticket } from '../types'
import TripSearchWidget from '../components/ticketing/TripSearchWidget'
import TripCard from '../components/ticketing/TripCard'
import ManageReservations from '../components/ticketing/ManageReservations'
import TicketBoardingPass from '../components/ticketing/TicketBoardingPass'

export default function TicketingPage() {
  const [activeTab, setActiveTab] = useState<'search' | 'manage'>('search')
  const [origin, setOrigin] = useState('Kigali')
  const [destination, setDestination] = useState('Musanze')
  const [departureDate, setDepartureDate] = useState(new Date().toISOString().slice(0, 10))
  const [shiftFilter, setShiftFilter] = useState('All')
  const [sortBy, setSortBy] = useState<'time' | 'price' | 'duration' | 'rating'>('time')

  const [trips, setTrips] = useState<Trip[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Newly created or active ticket for boarding pass modal
  const [activeTicket, setActiveTicket] = useState<Ticket | null>(null)

  // Overall ticketing stats
  const [stats, setStats] = useState({
    todaySold: 142,
    activeReservations: 18,
    todayRevenue: 345000,
  })

  const fetchTrips = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.searchTrips({
        from: origin || undefined,
        to: destination || undefined,
        date: departureDate || undefined,
      })
      setTrips(res.trips)
    } catch (err: any) {
      setError(err?.message || 'Failed to load available trips.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTrips()
  }, [])

  // Filtered and sorted trips
  const filteredTrips = useMemo(() => {
    let list = [...trips]

    // Shift filter
    if (shiftFilter !== 'All') {
      list = list.filter(t => t.shift === shiftFilter)
    }

    // Sorting
    list.sort((a, b) => {
      if (sortBy === 'time') {
        return a.departureTime.localeCompare(b.departureTime)
      } else if (sortBy === 'price') {
        return a.fare - b.fare
      } else if (sortBy === 'duration') {
        return a.durationMinutes - b.durationMinutes
      } else if (sortBy === 'rating') {
        return b.captain.rating - a.captain.rating
      }
      return 0
    })

    return list
  }, [trips, shiftFilter, sortBy])

  const handleTicketCreated = (ticket: Ticket) => {
    setActiveTicket(ticket)
    // Update local stats
    setStats(prev => ({
      ...prev,
      todaySold: ticket.status === 'Confirmed' ? prev.todaySold + ticket.seatsCount : prev.todaySold,
      activeReservations: ticket.status === 'Reserved' ? prev.activeReservations + ticket.seatsCount : prev.activeReservations,
      todayRevenue: ticket.status === 'Confirmed' ? prev.todayRevenue + ticket.totalAmount : prev.todayRevenue,
    }))
  }

  return (
    <div className="space-y-7 pb-12">
      {/* Top Banner & Quick Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-br from-[#0A2558] to-[#153e8a] rounded-3xl p-5 text-white shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-blue-200 uppercase tracking-wider">
              Tickets Issued Today
            </span>
            <div className="text-2xl font-black font-mono">{stats.todaySold} Seats</div>
            <div className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
              <TrendingUp size={13} />
              <span>Real-time bookings</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-red-400">
            <TicketIcon size={24} />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-gray-200/90 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Active Reservations
            </span>
            <div className="text-2xl font-black font-mono text-amber-600">
              {stats.activeReservations} Held
            </div>
            <div className="text-xs text-gray-500 font-medium">30-min seat guarantee</div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-amber-50 flex items-center justify-center text-amber-600">
            <Clock size={24} />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-5 border border-gray-200/90 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Today's Ticket Revenue
            </span>
            <div className="text-2xl font-black font-mono text-gray-900">
              {stats.todayRevenue.toLocaleString()} RWF
            </div>
            <div className="text-xs text-emerald-600 font-semibold flex items-center gap-1">
              <CheckCircle2 size={13} />
              <span>MoMo, Airtel & Cash</span>
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 flex items-center justify-center text-emerald-600">
            <DollarSign size={24} />
          </div>
        </div>
      </div>

      {/* Navigation Tabs: Search Trips vs Manage Reservations */}
      <div className="flex items-center justify-between border-b border-gray-200 pb-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'search'
                ? 'bg-[#0A2558] text-white shadow-md'
                : 'text-gray-600 hover:bg-white hover:text-gray-900'
            }`}
          >
            <Search size={15} />
            <span>Search & Book Departures</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('manage')}
            className={`px-5 py-2.5 rounded-2xl text-xs font-black transition-all flex items-center gap-2 ${
              activeTab === 'manage'
                ? 'bg-[#0A2558] text-white shadow-md'
                : 'text-gray-600 hover:bg-white hover:text-gray-900'
            }`}
          >
            <Clock size={15} />
            <span>Check Reservations & PNR Lookup</span>
          </button>
        </div>
      </div>

      {activeTab === 'search' ? (
        <div className="space-y-6">
          {/* Obilet Search Widget */}
          <TripSearchWidget
            origin={origin}
            destination={destination}
            departureDate={departureDate}
            shiftFilter={shiftFilter}
            onOriginChange={setOrigin}
            onDestinationChange={setDestination}
            onDateChange={setDepartureDate}
            onShiftFilterChange={setShiftFilter}
            onSearch={fetchTrips}
            loading={loading}
          />

          {/* Results Header & Sorting Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
            <div className="text-sm font-extrabold text-gray-800 flex items-center gap-2">
              <span>
                Available Departures ({filteredTrips.length})
              </span>
              <span className="text-xs text-gray-400 font-medium">
                · {origin || 'All'} to {destination || 'All'} · {departureDate}
              </span>
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-gray-400 font-bold uppercase text-[11px] flex items-center gap-1">
                <ArrowUpDown size={12} /> Sort by:
              </span>
              <select
                value={sortBy}
                onChange={e => setSortBy(e.target.value as any)}
                className="px-3 py-1.5 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 outline-none"
              >
                <option value="time">Departure Time (Earliest)</option>
                <option value="price">Lowest Fare</option>
                <option value="duration">Fastest Journey</option>
                <option value="rating">Top Driver Rating</option>
              </select>
            </div>
          </div>

          {/* Results List */}
          {loading ? (
            <div className="bg-white rounded-3xl p-16 text-center text-gray-400 border border-gray-200">
              <div className="w-10 h-10 border-3 border-red-600/30 border-t-red-600 rounded-full animate-spin mx-auto mb-3" />
              <p className="text-sm font-bold text-gray-700">Searching departures across Rwanda...</p>
              <p className="text-xs text-gray-400 mt-1">Checking live seat availability and route schedules</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border border-red-200 rounded-3xl p-8 text-center text-red-700 space-y-2">
              <AlertCircle size={28} className="mx-auto text-red-500" />
              <p className="text-sm font-bold">{error}</p>
              <button
                type="button"
                onClick={fetchTrips}
                className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold hover:bg-red-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : filteredTrips.length === 0 ? (
            <div className="bg-white rounded-3xl p-16 text-center text-gray-400 border border-gray-200 space-y-2">
              <BusIcon size={36} className="mx-auto text-gray-300" />
              <p className="text-base font-bold text-gray-700">No scheduled departures found</p>
              <p className="text-xs text-gray-400 max-w-md mx-auto">
                No active departures matched {origin} → {destination} for {departureDate}. Try selecting another date or viewing all destinations.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredTrips.map(trip => (
                <TripCard
                  key={trip.tripId}
                  trip={trip}
                  onTicketCreated={handleTicketCreated}
                />
              ))}
            </div>
          )}
        </div>
      ) : (
        <ManageReservations onViewBoardingPass={ticket => setActiveTicket(ticket)} />
      )}

      {/* Boarding Pass E-Ticket Modal */}
      {activeTicket && (
        <TicketBoardingPass
          ticket={activeTicket}
          onClose={() => setActiveTicket(null)}
          onPayNow={async () => {
            try {
              const confirmed = await api.confirmTicketPayment(activeTicket.id, 'MoMo')
              setActiveTicket(confirmed)
            } catch (err: any) {
              alert(err?.message || 'Payment confirmation failed.')
            }
          }}
        />
      )}
    </div>
  )
}
