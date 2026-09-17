import { useState, useEffect, useRef } from 'react'
import QRCode from 'qrcode'
import {
  Printer,
  CheckCircle2,
  Clock,
  Bus as BusIcon,
  ShieldCheck,
  Smartphone,
  Copy,
  Check,
  X,
  AlertTriangle,
} from 'lucide-react'
import type { Ticket } from '../../types'

interface Props {
  ticket: Ticket
  onClose?: () => void
  onPayNow?: () => void
}

export default function TicketBoardingPass({ ticket, onClose, onPayNow }: Props) {
  const [qrUrl, setQrUrl] = useState<string>('')
  const [copied, setCopied] = useState(false)
  const [smsSent, setSmsSent] = useState(false)
  const printRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    QRCode.toDataURL(
      ticket.qrCodeData || ticket.pnr,
      {
        width: 180,
        margin: 1,
        color: {
          dark: '#0A2558',
          light: '#FFFFFF',
        },
      },
      (err, url) => {
        if (!err && url) setQrUrl(url)
      }
    )
  }, [ticket])

  const handlePrint = () => {
    window.print()
  }

  const handleCopyPnr = () => {
    navigator.clipboard.writeText(ticket.pnr)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const handleSendSms = () => {
    setSmsSent(true)
    setTimeout(() => setSmsSent(false), 3500)
  }

  const isReserved = ticket.status === 'Reserved'
  const isCancelled = ticket.status === 'Cancelled'
  const isCheckedIn = ticket.status === 'CheckedIn'

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white rounded-3xl shadow-2xl max-w-xl w-full overflow-hidden border border-gray-100 flex flex-col my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-[#0A2558] to-[#153e8a] px-6 py-4 flex items-center justify-between text-white print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
              <BusIcon size={18} className="text-red-400" />
            </div>
            <div>
              <h3 className="text-base font-bold leading-tight">
                {isReserved ? 'Ticket Reservation Voucher' : 'Official E-Boarding Pass'}
              </h3>
              <p className="text-xs text-blue-200/70">Horizon Express · Rwanda Intercity</p>
            </div>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-full hover:bg-white/10 text-white/80 hover:text-white transition-colors"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Boarding Pass Body (Print Area) */}
        <div ref={printRef} className="p-6 sm:p-8 space-y-6 print:p-8">
          {/* Status Banner */}
          {isReserved ? (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
              <Clock className="text-amber-600 flex-shrink-0" size={24} />
              <div className="text-xs text-amber-900">
                <span className="font-bold text-sm block">Reservation Held (Pending Payment)</span>
                Seats are temporarily reserved. Please complete payment within the deadline to secure your seats.
              </div>
            </div>
          ) : isCancelled ? (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-center gap-3">
              <AlertTriangle className="text-red-600 flex-shrink-0" size={24} />
              <div className="text-xs text-red-900">
                <span className="font-bold text-sm block">Ticket Cancelled</span>
                This booking has been cancelled and the seats have been released.
              </div>
            </div>
          ) : (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-2.5 text-emerald-800 text-xs font-semibold">
                <CheckCircle2 size={18} className="text-emerald-600" />
                <span>{isCheckedIn ? 'Checked In · Ready for Boarding' : 'Confirmed & Paid · Valid for Travel'}</span>
              </div>
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                {ticket.paymentMethod}
              </span>
            </div>
          )}

          {/* Ticket Header (Brand & PNR) */}
          <div className="flex items-start justify-between border-b border-dashed border-gray-300 pb-5">
            <div>
              <div className="text-2xl font-black tracking-tight text-red-600">HORIZON</div>
              <div className="text-[10px] font-bold tracking-widest text-[#0A2558] uppercase">
                EXPRESS INTERCITY BUS
              </div>
              <div className="text-xs text-gray-500 mt-1">Route {ticket.routeNumber}</div>
            </div>

            <div className="text-right">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">
                PNR / Booking Reference
              </div>
              <div className="flex items-center justify-end gap-1.5 mt-0.5">
                <span className="text-xl font-extrabold font-mono text-[#0A2558]">{ticket.pnr}</span>
                <button
                  onClick={handleCopyPnr}
                  className="p-1 text-gray-400 hover:text-[#0A2558] print:hidden"
                  title="Copy PNR"
                >
                  {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
                </button>
              </div>
              <div className="text-[11px] text-gray-400 mt-0.5">{ticket.departureDate}</div>
            </div>
          </div>

          {/* Route Section */}
          <div className="grid grid-cols-3 items-center gap-2 py-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Departure</div>
              <div className="text-2xl font-black text-gray-800">{ticket.departureTime}</div>
              <div className="text-sm font-bold text-gray-700 truncate">{ticket.fromCity}</div>
              <div className="text-xs text-gray-400 truncate">{ticket.boardingStop || 'Main Terminal'}</div>
            </div>

            <div className="flex flex-col items-center justify-center">
              <div className="w-full flex items-center justify-center gap-1.5">
                <div className="h-0.5 flex-1 bg-gray-200 relative">
                  <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-red-500" />
                </div>
                <BusIcon size={16} className="text-red-500 flex-shrink-0" />
                <div className="h-0.5 flex-1 bg-gray-200" />
              </div>
              <span className="text-[10px] font-semibold text-gray-400 mt-1">Direct Journey</span>
            </div>

            <div className="text-right">
              <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Arrival</div>
              <div className="text-2xl font-black text-gray-800">{ticket.arrivalTime || '—:—'}</div>
              <div className="text-sm font-bold text-gray-700 truncate">{ticket.toCity}</div>
              <div className="text-xs text-gray-400 truncate">{ticket.dropoffStop || 'Bus Park'}</div>
            </div>
          </div>

          {/* Passenger & Seat Details */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50/80 rounded-2xl p-4 border border-gray-100">
            <div>
              <div className="text-[10px] font-bold text-gray-400 uppercase">Passenger</div>
              <div className="text-xs font-bold text-gray-800 truncate mt-0.5">{ticket.passengerName}</div>
              <div className="text-[11px] text-gray-500 truncate">{ticket.passengerPhone}</div>
            </div>

            <div>
              <div className="text-[10px] font-bold text-gray-400 uppercase">Seat Number(s)</div>
              <div className="text-sm font-black text-red-600 mt-0.5">#{ticket.seatNumbers}</div>
              <div className="text-[11px] text-gray-500">{ticket.seatsCount} {ticket.seatsCount === 1 ? 'Seat' : 'Seats'}</div>
            </div>

            <div>
              <div className="text-[10px] font-bold text-gray-400 uppercase">Bus / Vehicle</div>
              <div className="text-xs font-bold text-gray-800 truncate mt-0.5">{ticket.busPlate}</div>
              <div className="text-[11px] text-gray-500 truncate">{ticket.busModel || 'Coach'}</div>
            </div>

            <div>
              <div className="text-[10px] font-bold text-gray-400 uppercase">Total Fare</div>
              <div className="text-sm font-extrabold text-[#0A2558] mt-0.5">
                {ticket.totalAmount.toLocaleString()} RWF
              </div>
              <div className="text-[10px] text-gray-400 capitalize">{ticket.bookingType}</div>
            </div>
          </div>

          {/* Perforated Divider */}
          <div className="relative py-2">
            <div className="border-b-2 border-dashed border-gray-200" />
            <div className="absolute -left-10 sm:-left-12 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#f0f2f7] rounded-full" />
            <div className="absolute -right-10 sm:-right-12 top-1/2 -translate-y-1/2 w-6 h-6 bg-[#f0f2f7] rounded-full" />
          </div>

          {/* QR Code & Verification Block */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-28 h-28 bg-white p-1.5 rounded-xl border border-gray-200 shadow-sm flex items-center justify-center">
                {qrUrl ? (
                  <img src={qrUrl} alt="Ticket QR" className="w-full h-full object-contain" />
                ) : (
                  <div className="w-full h-full bg-gray-100 rounded animate-pulse" />
                )}
              </div>
              <div className="space-y-1 text-left">
                <div className="flex items-center gap-1.5 text-xs font-bold text-gray-700">
                  <ShieldCheck size={16} className="text-emerald-600" />
                  <span>Verified QR Code</span>
                </div>
                <p className="text-[11px] text-gray-500 max-w-[200px] leading-snug">
                  Present this QR code to the station agent or bus captain upon boarding.
                </p>
                <p className="text-[10px] font-mono text-gray-400">
                  Auth: {ticket.id.slice(0, 12)}
                </p>
              </div>
            </div>

            {/* Simulated Barcode */}
            <div className="hidden sm:flex flex-col items-end">
              <div className="flex gap-0.5 items-center h-10 px-2 bg-gray-50 rounded border border-gray-200">
                {[4, 2, 6, 3, 5, 2, 7, 3, 2, 5, 6, 2, 4, 6, 3, 5, 2, 4, 3, 5].map((h, i) => (
                  <div
                    key={i}
                    className="w-1 bg-gray-800"
                    style={{ height: `${h * 4}px` }}
                  />
                ))}
              </div>
              <span className="text-[9px] font-mono text-gray-400 mt-1 tracking-widest">{ticket.pnr}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons Footer */}
        <div className="bg-gray-50 px-6 py-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100 transition-colors shadow-sm"
            >
              <Printer size={15} />
              <span>Print Boarding Pass</span>
            </button>

            <button
              onClick={handleSendSms}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-gray-200 rounded-xl text-xs font-bold text-gray-700 hover:bg-gray-100 transition-colors shadow-sm"
            >
              <Smartphone size={15} />
              <span>{smsSent ? 'SMS Sent!' : 'Send to Phone'}</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {isReserved && onPayNow && (
              <button
                onClick={onPayNow}
                className="inline-flex items-center gap-2 px-5 py-2 bg-gradient-to-r from-emerald-600 to-emerald-700 text-white rounded-xl text-xs font-bold hover:from-emerald-700 hover:to-emerald-800 shadow-md shadow-emerald-600/20 transition-all"
              >
                <span>Pay Now ({ticket.totalAmount.toLocaleString()} RWF)</span>
              </button>
            )}

            {onClose && (
              <button
                onClick={onClose}
                className="px-4 py-2 bg-[#0A2558] text-white rounded-xl text-xs font-bold hover:bg-[#153e8a] transition-colors"
              >
                Done
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
