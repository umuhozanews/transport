import {
  ArrowLeftRight,
  Calendar,
  MapPin,
  Search,
  Sparkles,
} from 'lucide-react'

interface Props {
  origin: string
  destination: string
  departureDate: string
  shiftFilter: string
  onOriginChange: (val: string) => void
  onDestinationChange: (val: string) => void
  onDateChange: (val: string) => void
  onShiftFilterChange: (val: string) => void
  onSearch: () => void
  loading?: boolean
}

const POPULAR_CITIES = [
  'Kigali',
  'Musanze',
  'Huye',
  'Rubavu',
  'Rusizi',
  'Rwamagana',
  'Nyagatare',
  'Muhanga',
]

export default function TripSearchWidget({
  origin,
  destination,
  departureDate,
  shiftFilter,
  onOriginChange,
  onDestinationChange,
  onDateChange,
  onShiftFilterChange,
  onSearch,
  loading = false,
}: Props) {
  const todayStr = new Date().toISOString().slice(0, 10)
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  const tomorrowStr = tomorrow.toISOString().slice(0, 10)

  const handleSwap = () => {
    const temp = origin
    onOriginChange(destination)
    onDestinationChange(temp)
  }

  const isToday = departureDate === todayStr
  const isTomorrow = departureDate === tomorrowStr

  return (
    <div className="bg-white rounded-3xl border border-gray-200/80 p-5 sm:p-7 shadow-xl shadow-gray-200/50 space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-gray-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-red-100 text-red-700 tracking-wide uppercase">
              Obilet Powered
            </span>
            <h2 className="text-xl font-black text-gray-800 tracking-tight">
              Online Bus Ticketing & Seat Reservation
            </h2>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Search scheduled departures across Rwanda, pick your exact seat, and pay now or reserve.
          </p>
        </div>

        {/* Quick Rwanda Routes Shortcuts */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
          <span className="text-gray-400 text-[11px] font-medium mr-1 flex items-center gap-1">
            <Sparkles size={12} className="text-amber-500" /> Popular:
          </span>
          <button
            type="button"
            onClick={() => { onOriginChange('Kigali'); onDestinationChange('Musanze') }}
            className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-600 font-semibold transition-colors"
          >
            Kigali ⇄ Musanze
          </button>
          <button
            type="button"
            onClick={() => { onOriginChange('Kigali'); onDestinationChange('Huye') }}
            className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-600 font-semibold transition-colors"
          >
            Kigali ⇄ Huye
          </button>
          <button
            type="button"
            onClick={() => { onOriginChange('Kigali'); onDestinationChange('Rubavu') }}
            className="px-2.5 py-1 rounded-lg bg-gray-100 hover:bg-red-50 hover:text-red-700 text-gray-600 font-semibold transition-colors"
          >
            Kigali ⇄ Rubavu
          </button>
        </div>
      </div>

      {/* Main Search Bar (Obilet Grid) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        {/* Origin */}
        <div className="lg:col-span-3 relative">
          <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 ml-1">
            From (Origin)
          </label>
          <div className="relative">
            <MapPin size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <select
              value={origin}
              onChange={e => onOriginChange(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-bold text-gray-800 focus:bg-white focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all outline-none"
            >
              <option value="">All Origins (Rwanda)</option>
              {POPULAR_CITIES.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Swap Button */}
        <div className="hidden lg:flex lg:col-span-1 justify-center pt-5">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap Origin & Destination"
            className="w-10 h-10 rounded-full border border-gray-200 bg-white hover:bg-red-50 hover:border-red-300 text-gray-600 hover:text-red-600 flex items-center justify-center transition-all shadow-sm active:scale-95"
          >
            <ArrowLeftRight size={16} />
          </button>
        </div>

        {/* Destination */}
        <div className="lg:col-span-3 relative">
          <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1 ml-1">
            To (Destination)
          </label>
          <div className="relative">
            <MapPin size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-red-500" />
            <select
              value={destination}
              onChange={e => onDestinationChange(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-bold text-gray-800 focus:bg-white focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all outline-none"
            >
              <option value="">All Destinations (Rwanda)</option>
              {POPULAR_CITIES.map(c => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Departure Date */}
        <div className="lg:col-span-3 relative">
          <div className="flex items-center justify-between mb-1 ml-1 mr-1">
            <label className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
              Departure Date
            </label>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onDateChange(todayStr)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition-colors ${
                  isToday ? 'bg-red-600 text-white' : 'text-gray-500 bg-gray-100 hover:bg-gray-200'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => onDateChange(tomorrowStr)}
                className={`text-[10px] font-bold px-2 py-0.5 rounded-md transition-colors ${
                  isTomorrow ? 'bg-red-600 text-white' : 'text-gray-500 bg-gray-100 hover:bg-gray-200'
                }`}
              >
                Tomorrow
              </button>
            </div>
          </div>

          <div className="relative">
            <Calendar size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="date"
              value={departureDate}
              min={todayStr}
              onChange={e => onDateChange(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-bold text-gray-800 focus:bg-white focus:border-red-500 focus:ring-4 focus:ring-red-500/10 transition-all outline-none"
            />
          </div>
        </div>

        {/* Find Bus Ticket CTA Button */}
        <div className="lg:col-span-2 pt-0 sm:pt-5 lg:pt-5">
          <button
            type="button"
            onClick={onSearch}
            disabled={loading}
            className="w-full py-3.5 px-5 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-2xl text-sm font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-red-600/25 active:scale-95 transition-all disabled:opacity-60"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Search size={18} />
                <span>Find Bus Ticket</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Shift Time Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-gray-100 text-xs">
        <span className="text-[11px] font-bold text-gray-400 uppercase mr-1">Time of Day:</span>
        {[
          { id: 'All', label: 'All Departures' },
          { id: 'Morning', label: 'Morning (06:00 – 12:00)' },
          { id: 'Afternoon', label: 'Afternoon (12:00 – 17:00)' },
          { id: 'Evening', label: 'Evening (17:00 – 21:00)' },
        ].map(item => {
          const isActive = shiftFilter === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onShiftFilterChange(item.id)}
              className={`px-3 py-1.5 rounded-xl font-bold transition-all ${
                isActive
                  ? 'bg-[#0A2558] text-white shadow-sm'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {item.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
