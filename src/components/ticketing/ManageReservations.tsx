import { useState, useEffect } from 'react'
import {
  Search,
  Clock,
  QrCode,
  Bus as BusIcon,
  Trash2,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react'
import { api } from '../../api/client'
import type { Ticket, PaymentMethod } from '../../types'

interface Props {
  onViewBoardingPass: (ticket: Ticket) => void
}

function CountdownTimer({ targetDate }: { targetDate: string }) {
  const [timeLeft, setTimeLeft] = useState<string>('')
  const [isExpired, setIsExpired] = useState(false)

  useEffect(() => {
    const update = () => {
      const now = Date.now()
      const target = new Date(targetDate).getTime()
      const diff = target - now
      if (diff <= 0) {
        setTimeLeft('Expired')
        setIsExpired(true)
      } else {
        const m = Math.floor(diff / 60000)
        const s = Math.floor((diff % 60000) / 1000)
        setTimeLeft(`${m}m ${s < 10 ? '0' : ''}${s}s`)
      }
    }

    update()
    const interval = setInterval(update, 1000)
    return () => clearInterval(interval)
  }, [targetDate])

  return (
    <span
      className={`font-mono text-xs font-black ${
        isExpired ? 'text-red-600' : 'text-amber-700 animate-pulse'
      }`}
    >
      {timeLeft}
    </span>
  )
}

export default function ManageReservations({ onViewBoardingPass }: Props) {
  const [pnrInput, setPnrInput] = useState('')
  const [phoneInput, setPhoneInput] = useState('')
  const [tickets, setTickets] = useState<Ticket[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Payment modal state for reserved ticket
  const [payingTicket, setPayingTicket] = useState<Ticket | null>(null)
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('MoMo')
  const [paying, setPaying] = useState(false)

  // Load initial list of recent tickets / reservations
  const loadRecent = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await api.getTickets()
      setTickets(data)
    } catch (err: any) {
      setError(err?.message || 'Failed to load tickets.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadRecent()
  }, [])

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pnrInput.trim() && !phoneInput.trim()) {
      loadRecent()
      return
    }

    setLoading(true)
    setError(null)
    setSearched(true)
    try {
      const results = await api.lookupTicket({
        pnr: pnrInput.trim() || undefined,
        phone: phoneInput.trim() || undefined,
      })
      setTickets(results)
    } catch (err: any) {
      setError(err?.message || 'No booking found matching your criteria.')
      setTickets([])
    } finally {
      setLoading(false)
    }
  }

  const handlePayConfirm = async () => {
    if (!payingTicket) return
    setPaying(true)
    try {
      const updated = await api.confirmTicketPayment(payingTicket.id, selectedMethod)
      setTickets(prev => prev.map(t => (t.id === updated.id ? updated : t)))
      setPayingTicket(null)
      onViewBoardingPass(updated)
    } catch (err: any) {
      alert(err?.message || 'Payment confirmation failed.')
    } finally {
      setPaying(false)
    }
  }

  const handleCancel = async (ticket: Ticket) => {
    if (!confirm(`Are you sure you want to cancel booking ${ticket.pnr}? Seats will be released immediately.`)) {
      return
    }
    try {
      const updated = await api.cancelTicket(ticket.id)
      setTickets(prev => prev.map(t => (t.id === updated.id ? updated : t)))
    } catch (err: any) {
      alert(err?.message || 'Failed to cancel ticket.')
    }
  }

  const handleCheckin = async (ticket: Ticket) => {
    try {
      const updated = await api.checkinTicket(ticket.id)
      setTickets(prev => prev.map(t => (t.id === updated.id ? updated : t)))
    } catch (err: any) {
      alert(err?.message || 'Failed to check in ticket.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Lookup Card */}
      <div className="bg-white rounded-3xl border border-gray-200/90 p-5 sm:p-7 shadow-sm space-y-4">
        <div>
          <h3 className="text-base font-extrabold text-gray-800">
            Check Reservation & Manage Bookings
          </h3>
          <p className="text-xs text-gray-500 mt-0.5">
            Search by your PNR code (e.g. <strong className="font-mono text-gray-700">HZ-A1B2C3</strong>) or Passenger Phone number to complete payment or view tickets.
          </p>
        </div>

        <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5 relative">
            <input
              type="text"
              value={pnrInput}
              onChange={e => setPnrInput(e.target.value.toUpperCase())}
              placeholder="Enter PNR code (e.g. HZ-948123)"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold text-gray-800 font-mono focus:bg-white focus:border-red-500 outline-none uppercase"
            />
          </div>

          <div className="sm:col-span-5 relative">
            <input
              type="text"
              value={phoneInput}
              onChange={e => setPhoneInput(e.target.value)}
              placeholder="Or enter Phone Number (+250 7...)"
              className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-xs font-bold text-gray-800 focus:bg-white focus:border-red-500 outline-none"
            />
          </div>

          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              disabled={loading}
              className="flex-1 py-3 px-4 bg-[#0A2558] hover:bg-[#153e8a] text-white rounded-2xl text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all"
            >
              <Search size={15} />
              <span>Lookup</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setPnrInput('')
                setPhoneInput('')
                setSearched(false)
                loadRecent()
              }}
              title="Reset search"
              className="p-3 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-2xl transition-colors"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        </form>
      </div>

      {/* Results List */}
      <div className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-xs font-bold text-red-700 flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-500 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}
        <div className="flex items-center justify-between px-1">
          <div className="text-xs font-extrabold text-gray-700 uppercase tracking-wider">
            {searched ? 'Search Results' : 'Recent Bookings & Reservations'} ({tickets.length})
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-12 text-center text-gray-400">
            <div className="w-8 h-8 border-2 border-[#0A2558]/30 border-t-[#0A2558] rounded-full animate-spin mx-auto mb-2" />
            <span className="text-xs font-bold">Retrieving tickets...</span>
          </div>
        ) : tickets.length === 0 ? (
          <div className="bg-white rounded-3xl p-12 text-center text-gray-400 border border-gray-200 space-y-2">
            <Search size={32} className="mx-auto text-gray-300" />
            <p className="text-sm font-bold text-gray-600">No matching tickets found</p>
            <p className="text-xs text-gray-400 max-w-sm mx-auto">
              Please double check the PNR booking reference code or phone number.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tickets.map(ticket => {
              const isReserved = ticket.status === 'Reserved'
              const isConfirmed = ticket.status === 'Confirmed'
              const isCancelled = ticket.status === 'Cancelled'
              const isCheckedIn = ticket.status === 'CheckedIn'

              return (
                <div
                  key={ticket.id}
                  className={`bg-white rounded-3xl border p-5 sm:p-6 space-y-4 shadow-sm transition-all ${
                    isReserved
                      ? 'border-amber-300 bg-amber-50/20'
                      : isCancelled
                      ? 'border-gray-200 opacity-60'
                      : 'border-gray-200/90'
                  }`}
                >
                  {/* Top Bar: PNR & Status */}
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-gray-400 uppercase">PNR:</span>
                      <span className="text-sm font-black font-mono text-[#0A2558]">
                        {ticket.pnr}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {isReserved && ticket.reservedUntil && (
                        <div className="flex items-center gap-1 text-[11px] bg-amber-100 text-amber-900 px-2.5 py-0.5 rounded-full font-bold">
                          <Clock size={12} className="text-amber-600" />
                          <CountdownTimer targetDate={ticket.reservedUntil} />
                        </div>
                      )}

                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full tracking-wider ${
                          isConfirmed
                            ? 'bg-emerald-100 text-emerald-800'
                            : isReserved
                            ? 'bg-amber-100 text-amber-900'
                            : isCheckedIn
                            ? 'bg-blue-100 text-blue-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </div>
                  </div>

                  {/* Route & Passenger */}
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-[10px] font-bold text-gray-400 uppercase">Route</div>
                      <div className="font-extrabold text-gray-800 text-sm mt-0.5">
                        {ticket.fromCity} → {ticket.toCity}
                      </div>
                      <div className="text-gray-400 text-[11px]">
                        {ticket.departureDate} at {ticket.departureTime}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="text-[10px] font-bold text-gray-400 uppercase">Passenger</div>
                      <div className="font-bold text-gray-800 truncate mt-0.5">
                        {ticket.passengerName}
                      </div>
                      <div className="text-gray-400 text-[11px] font-mono">
                        {ticket.passengerPhone}
                      </div>
                    </div>
                  </div>

                  {/* Seats & Amount Pill */}
                  <div className="bg-gray-50 rounded-2xl p-3 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <BusIcon size={16} className="text-red-600" />
                      <span className="font-bold text-gray-700">
                        Seats: <strong className="text-red-600 font-mono">#{ticket.seatNumbers}</strong>
                      </span>
                      <span className="text-gray-400">({ticket.busPlate})</span>
                    </div>

                    <div className="text-right font-mono font-black text-sm text-gray-900">
                      {ticket.totalAmount.toLocaleString()} RWF
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-100">
                    <button
                      type="button"
                      onClick={() => onViewBoardingPass(ticket)}
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0A2558] hover:text-red-600 transition-colors"
                    >
                      <QrCode size={15} />
                      <span>E-Boarding Pass</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {isReserved && (
                        <button
                          type="button"
                          onClick={() => setPayingTicket(ticket)}
                          className="px-3.5 py-1.5 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl text-xs font-bold hover:from-emerald-700 hover:to-emerald-800 shadow-sm transition-all"
                        >
                          Complete Payment
                        </button>
                      )}

                      {isConfirmed && (
                        <button
                          type="button"
                          onClick={() => handleCheckin(ticket)}
                          className="px-3 py-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-xl text-xs font-bold transition-colors"
                        >
                          Check In
                        </button>
                      )}

                      {!isCancelled && (
                        <button
                          type="button"
                          onClick={() => handleCancel(ticket)}
                          className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                          title="Cancel Ticket"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Modal: Complete Payment for Reserved Ticket */}
      {payingTicket && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-5">
            <div>
              <h4 className="text-base font-extrabold text-gray-900">
                Complete Payment for Reservation
              </h4>
              <p className="text-xs text-gray-500 mt-1">
                PNR: <strong className="font-mono text-[#0A2558]">{payingTicket.pnr}</strong> · Route {payingTicket.routeNumber} ({payingTicket.fromCity} → {payingTicket.toCity})
              </p>
            </div>

            <div className="bg-gray-50 rounded-2xl p-4 flex items-center justify-between text-sm">
              <span className="text-gray-600 font-medium">Total Amount Due:</span>
              <span className="text-xl font-black text-red-600 font-mono">
                {payingTicket.totalAmount.toLocaleString()} RWF
              </span>
            </div>

            <div className="space-y-2">
              <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                Select Payment Method
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'MoMo', label: 'MTN MoMo' },
                  { id: 'Airtel', label: 'Airtel Money' },
                  { id: 'Card', label: 'Bank Card' },
                  { id: 'Cash', label: 'Cash at Counter' },
                ].map(pm => (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setSelectedMethod(pm.id as PaymentMethod)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                      selectedMethod === pm.id
                        ? 'bg-[#0A2558] text-white border-[#0A2558]'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setPayingTicket(null)}
                className="px-4 py-2 text-xs font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handlePayConfirm}
                disabled={paying}
                className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-600/20 transition-all"
              >
                {paying ? 'Processing...' : 'Confirm & Issue Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
