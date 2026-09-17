import { useState, useEffect } from 'react'
import {
  Wifi,
  Wind,
  Zap,
  Luggage,
  Clock,
  Star,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Banknote,
  Smartphone,
  Bus as BusIcon,
  Flame,
} from 'lucide-react'
import { api } from '../../api/client'
import type { Trip, SeatInfo, Ticket, PaymentMethod } from '../../types'
import BusSeatMap from './BusSeatMap'

interface Props {
  trip: Trip
  onTicketCreated: (ticket: Ticket) => void
}

export default function TripCard({ trip, onTicketCreated }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [loadingSeats, setLoadingSeats] = useState(false)
  const [seats, setSeats] = useState<SeatInfo[]>([])
  const [selectedSeats, setSelectedSeats] = useState<number[]>([])

  // Passenger & Booking state
  const [bookingMode, setBookingMode] = useState<'Purchase' | 'Reservation'>('Purchase')
  const [passengerName, setPassengerName] = useState('')
  const [passengerPhone, setPassengerPhone] = useState('')
  const [passengerEmail, setPassengerEmail] = useState('')
  const [passengerGender, setPassengerGender] = useState<'Male' | 'Female'>('Male')
  const [passengerIdNumber, setPassengerIdNumber] = useState('')
  const [boardingStop, setBoardingStop] = useState(trip.stops[0]?.name || trip.from)
  const [dropoffStop, setDropoffStop] = useState(trip.stops[trip.stops.length - 1]?.name || trip.to)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('MoMo')
  const [momoNumber, setMomoNumber] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // Load seats when expanding
  useEffect(() => {
    if (expanded && seats.length === 0) {
      setLoadingSeats(true)
      api
        .getTripSeats(trip.tripId)
        .then(res => setSeats(res.seats))
        .catch(err => console.error('Failed to load seats', err))
        .finally(() => setLoadingSeats(false))
    }
  }, [expanded, trip.tripId, seats.length])

  const handleToggleSeat = (seatNumber: number, gender?: 'Male' | 'Female') => {
    setErrorMsg(null)
    if (gender) setPassengerGender(gender)
    setSelectedSeats(prev =>
      prev.includes(seatNumber) ? prev.filter(s => s !== seatNumber) : [...prev, seatNumber]
    )
  }

  const handleSubmitBooking = async (e: React.FormEvent) => {
    e.preventDefault()
    if (selectedSeats.length === 0) {
      setErrorMsg('Please select at least one seat on the bus layout above.')
      return
    }
    if (!passengerName.trim()) {
      setErrorMsg('Please enter passenger full name.')
      return
    }
    if (!passengerPhone.trim()) {
      setErrorMsg('Please enter passenger phone number for ticket SMS / verification.')
      return
    }

    setSubmitting(true)
    setErrorMsg(null)
    try {
      const ticket = await api.bookTicket({
        routeNumber: trip.routeNumber,
        fromCity: trip.from,
        toCity: trip.to,
        departureDate: trip.departureDate,
        departureTime: trip.departureTime,
        arrivalTime: trip.arrivalTime,
        busPlate: trip.bus.regNumber,
        busModel: trip.bus.model,
        captainName: trip.captain.name,
        seatNumbers: selectedSeats,
        passengerName: passengerName.trim(),
        passengerPhone: passengerPhone.trim(),
        passengerEmail: passengerEmail.trim() || undefined,
        passengerGender,
        passengerIdNumber: passengerIdNumber.trim() || undefined,
        boardingStop,
        dropoffStop,
        unitPrice: trip.fare,
        paymentMethod,
        bookingType: bookingMode,
      })

      // Refresh seats
      const refreshed = await api.getTripSeats(trip.tripId)
      setSeats(refreshed.seats)
      setSelectedSeats([])
      onTicketCreated(ticket)
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to complete booking. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  const totalAmount = selectedSeats.length * trip.fare
  const isFewSeats = trip.availableSeats > 0 && trip.availableSeats <= 8

  return (
    <div className="bg-white rounded-3xl border border-gray-200/90 hover:border-gray-300 shadow-sm transition-all overflow-hidden">
      {/* Top Banner & Operator */}
      <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        {/* Left Section: Times & Journey */}
        <div className="flex-1 space-y-4">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
              <span className="text-xs font-black tracking-wider text-red-600 uppercase">
                {trip.operator}
              </span>
            </div>
            <span className="text-gray-300">·</span>
            <span className="text-xs font-bold text-gray-500">{trip.scheduleName}</span>
            <span className="text-gray-300">·</span>
            <span className="text-xs font-semibold text-gray-400">Route {trip.routeNumber}</span>
          </div>

          {/* Times & Path Graphic */}
          <div className="flex items-center gap-4 sm:gap-8">
            <div>
              <div className="text-2xl font-black text-gray-900 tracking-tight">{trip.departureTime}</div>
              <div className="text-sm font-bold text-gray-800">{trip.from}</div>
              <div className="text-xs text-gray-400 truncate max-w-[140px]">{trip.stops[0]?.name || 'Main Terminal'}</div>
            </div>

            {/* Duration Line */}
            <div className="flex-1 max-w-[160px] flex flex-col items-center">
              <span className="text-[11px] font-bold text-gray-500 flex items-center gap-1 mb-1">
                <Clock size={12} className="text-gray-400" />
                {trip.duration}
              </span>
              <div className="w-full flex items-center gap-1">
                <div className="w-2 h-2 rounded-full border-2 border-red-500 bg-white" />
                <div className="h-0.5 flex-1 bg-gray-200 relative">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-gray-400" />
                </div>
                <div className="w-2 h-2 rounded-full bg-red-500" />
              </div>
              <span className="text-[10px] text-gray-400 mt-1">{trip.distanceKm} km · Direct</span>
            </div>

            <div>
              <div className="text-2xl font-black text-gray-900 tracking-tight">{trip.arrivalTime}</div>
              <div className="text-sm font-bold text-gray-800">{trip.to}</div>
              <div className="text-xs text-gray-400 truncate max-w-[140px]">
                {trip.stops[trip.stops.length - 1]?.name || 'Bus Park'}
              </div>
            </div>
          </div>

          {/* Bus Features & Amenities (Obilet signature) */}
          <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-gray-500">
            <span className="flex items-center gap-1 font-medium" title="Free 4G Wi-Fi">
              <Wifi size={14} className="text-emerald-600" /> Wi-Fi
            </span>
            <span className="flex items-center gap-1 font-medium" title="Climate AC">
              <Wind size={14} className="text-blue-500" /> AC
            </span>
            <span className="flex items-center gap-1 font-medium" title="USB Power Outlet">
              <Zap size={14} className="text-amber-500" /> USB
            </span>
            <span className="flex items-center gap-1 font-medium" title="20kg Free Luggage">
              <Luggage size={14} className="text-purple-500" /> 20kg
            </span>
            <span className="text-gray-300">|</span>
            <span className="text-[11px] text-gray-500">
              {trip.bus.model} ({trip.bus.regNumber})
            </span>
            <span className="flex items-center gap-1 text-[11px] text-amber-600 font-bold">
              <Star size={12} className="fill-amber-400 text-amber-400" />
              {trip.captain.rating.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Right Section: Price & CTA Button */}
        <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-4 sm:pt-0 border-gray-100 gap-3">
          <div className="text-left sm:text-right">
            {isFewSeats && (
              <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-red-600 bg-red-50 px-2 py-0.5 rounded-full mb-1">
                <Flame size={12} className="fill-red-500 text-red-500" />
                Only {trip.availableSeats} seats left!
              </span>
            )}
            <div className="text-2xl sm:text-3xl font-black text-gray-900 font-mono tracking-tight">
              {trip.fare.toLocaleString()} <span className="text-sm font-semibold text-gray-500">RWF</span>
            </div>
            <div className="text-[11px] text-gray-400">per passenger · tax incl.</div>
          </div>

          <button
            type="button"
            onClick={() => setExpanded(prev => !prev)}
            className={`px-6 py-3 rounded-2xl text-xs font-black flex items-center gap-2 transition-all shadow-md active:scale-95 whitespace-nowrap ${
              expanded
                ? 'bg-gray-800 text-white hover:bg-gray-900'
                : 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-red-600/20'
            }`}
          >
            <span>{expanded ? 'Close Seat Map' : 'Select Seat (Koltuk Seç)'}</span>
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {/* Expanded Accordion: 2D Seat Map & Checkout Panel */}
      {expanded && (
        <div className="bg-slate-50 border-t border-gray-200 p-5 sm:p-8 space-y-8 animate-in fade-in duration-200">
          {loadingSeats ? (
            <div className="flex flex-col items-center justify-center py-12 text-gray-400 gap-3">
              <div className="w-8 h-8 border-3 border-red-600/30 border-t-red-600 rounded-full animate-spin" />
              <span className="text-xs font-bold">Loading real-time bus floor plan...</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Left Column: Interactive 2D Seat Map */}
              <div className="lg:col-span-6 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-extrabold text-gray-800 flex items-center gap-2">
                    <BusIcon size={16} className="text-red-600" />
                    <span>Select Your Seat on the Coach</span>
                  </h4>
                  <span className="text-xs text-gray-400">
                    {trip.availableSeats} of {trip.totalSeats} seats open
                  </span>
                </div>

                <BusSeatMap
                  capacity={trip.bus.capacity}
                  seats={seats}
                  fare={trip.fare}
                  selectedSeats={selectedSeats}
                  onToggleSeat={handleToggleSeat}
                />
              </div>

              {/* Right Column: Obilet Booking & Reservation Form */}
              <div className="lg:col-span-6">
                <div className="bg-white rounded-3xl border border-gray-200/90 p-5 sm:p-7 shadow-sm space-y-6">
                  {/* Mode Selector: Purchase vs Reservation (Obilet Dual Mode) */}
                  <div className="space-y-2">
                    <div className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                      Booking Choice
                    </div>
                    <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-2xl">
                      <button
                        type="button"
                        onClick={() => setBookingMode('Purchase')}
                        className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                          bookingMode === 'Purchase'
                            ? 'bg-white text-[#0A2558] shadow-sm'
                            : 'text-gray-500 hover:text-gray-800'
                        }`}
                      >
                        <CheckCircle2 size={15} className={bookingMode === 'Purchase' ? 'text-emerald-600' : 'text-gray-400'} />
                        <span>Pay Now (Instant Ticket)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setBookingMode('Reservation')}
                        className={`py-2.5 px-3 rounded-xl text-xs font-black transition-all flex items-center justify-center gap-1.5 ${
                          bookingMode === 'Reservation'
                            ? 'bg-white text-amber-800 shadow-sm'
                            : 'text-gray-500 hover:text-gray-800'
                        }`}
                      >
                        <Clock size={15} className={bookingMode === 'Reservation' ? 'text-amber-600' : 'text-gray-400'} />
                        <span>Reserve & Hold (Pay Later)</span>
                      </button>
                    </div>

                    {bookingMode === 'Reservation' && (
                      <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2">
                        <Clock size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                        <span>
                          <strong>30-Minute Hold Guarantee:</strong> We hold your chosen seat(s) without payment now. You will receive a Reservation PNR to complete payment online or at any station desk before the deadline.
                        </span>
                      </div>
                    )}
                  </div>

                  <form onSubmit={handleSubmitBooking} className="space-y-4">
                    {errorMsg && (
                      <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-700 flex items-center gap-2">
                        <AlertCircle size={16} className="text-red-500 flex-shrink-0" />
                        <span>{errorMsg}</span>
                      </div>
                    )}

                    {/* Passenger Name & Phone */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={passengerName}
                          onChange={e => setPassengerName(e.target.value)}
                          placeholder="e.g. Jean Pierre Gasana"
                          className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/10 outline-none transition-all"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                          Phone Number *
                        </label>
                        <input
                          type="tel"
                          required
                          value={passengerPhone}
                          onChange={e => setPassengerPhone(e.target.value)}
                          placeholder="+250 788 123 456"
                          className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/10 outline-none transition-all"
                        />
                      </div>
                    </div>

                    {/* Gender & National ID */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                          Passenger Gender
                        </label>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => setPassengerGender('Male')}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                              passengerGender === 'Male'
                                ? 'bg-blue-50 border-blue-400 text-blue-800 font-extrabold'
                                : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            Male
                          </button>
                          <button
                            type="button"
                            onClick={() => setPassengerGender('Female')}
                            className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                              passengerGender === 'Female'
                                ? 'bg-pink-50 border-pink-400 text-pink-800 font-extrabold'
                                : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                            }`}
                          >
                            Female
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                          National ID / Passport (Optional)
                        </label>
                        <input
                          type="text"
                          value={passengerIdNumber}
                          onChange={e => setPassengerIdNumber(e.target.value)}
                          placeholder="1199..."
                          className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/10 outline-none transition-all"
                        />
                      </div>
                    </div>

                    {/* Email (Optional) */}
                    <div>
                      <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                        Email Address (Optional for E-Ticket receipt)
                      </label>
                      <input
                        type="email"
                        value={passengerEmail}
                        onChange={e => setPassengerEmail(e.target.value)}
                        placeholder="passenger@example.com"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-red-500 focus:ring-2 focus:ring-red-500/10 outline-none transition-all"
                      />
                    </div>

                    {/* Boarding & Drop-off Stops */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                          Boarding Station
                        </label>
                        <select
                          value={boardingStop}
                          onChange={e => setBoardingStop(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-red-500 outline-none transition-all"
                        >
                          {trip.stops.map(s => (
                            <option key={s.name} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-1">
                          Drop-Off Station
                        </label>
                        <select
                          value={dropoffStop}
                          onChange={e => setDropoffStop(e.target.value)}
                          className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 focus:bg-white focus:border-red-500 outline-none transition-all"
                        >
                          {trip.stops.map(s => (
                            <option key={s.name} value={s.name}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Payment Method (if Pay Now) */}
                    {bookingMode === 'Purchase' && (
                      <div className="space-y-2 pt-2 border-t border-gray-100">
                        <label className="block text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                          Payment Method
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {[
                            { id: 'MoMo', label: 'MTN MoMo', icon: Smartphone, color: 'text-amber-600' },
                            { id: 'Airtel', label: 'Airtel Money', icon: Smartphone, color: 'text-red-600' },
                            { id: 'Card', label: 'Bank Card', icon: CreditCard, color: 'text-blue-600' },
                            { id: 'Cash', label: 'Cash at Desk', icon: Banknote, color: 'text-emerald-600' },
                          ].map(pm => {
                            const isSelected = paymentMethod === pm.id
                            const Icon = pm.icon
                            return (
                              <button
                                key={pm.id}
                                type="button"
                                onClick={() => setPaymentMethod(pm.id as PaymentMethod)}
                                className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all ${
                                  isSelected
                                    ? 'bg-[#0A2558] border-[#0A2558] text-white shadow-sm'
                                    : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                                }`}
                              >
                                <Icon size={16} className={isSelected ? 'text-white' : pm.color} />
                                <span>{pm.label}</span>
                              </button>
                            )
                          })}
                        </div>

                        {(paymentMethod === 'MoMo' || paymentMethod === 'Airtel') && (
                          <div className="pt-2">
                            <input
                              type="tel"
                              value={momoNumber}
                              onChange={e => setMomoNumber(e.target.value)}
                              placeholder={`Enter ${paymentMethod} Number for prompt (or leave blank to use contact phone)`}
                              className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-800 outline-none"
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {/* Total & Submit Button */}
                    <div className="pt-3 border-t border-gray-100 space-y-3">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-gray-500 font-medium">
                          Seats: <strong className="text-gray-800">#{selectedSeats.sort((a,b)=>a-b).join(', #') || 'None'}</strong>
                        </span>
                        <div className="text-right">
                          <span className="text-[11px] text-gray-400 mr-2">Total:</span>
                          <span className="text-xl font-black text-red-600 font-mono">
                            {totalAmount.toLocaleString()} RWF
                          </span>
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting || selectedSeats.length === 0}
                        className={`w-full py-3.5 px-6 rounded-2xl text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg transition-all active:scale-98 disabled:opacity-50 ${
                          bookingMode === 'Purchase'
                            ? 'bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white shadow-red-600/25'
                            : 'bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white shadow-amber-600/25'
                        }`}
                      >
                        {submitting ? (
                          <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        ) : (
                          <>
                            <ShieldCheck size={16} />
                            <span>
                              {bookingMode === 'Purchase'
                                ? `Pay & Confirm Ticket (${totalAmount.toLocaleString()} RWF)`
                                : `Confirm Seat Reservation (${selectedSeats.length} Seats)`}
                            </span>
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
