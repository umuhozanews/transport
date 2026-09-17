import { useState, useMemo } from 'react'
import {
  User,
  Check,
  Disc,
  Info,
} from 'lucide-react'
import type { SeatInfo } from '../../types'

interface Props {
  capacity?: number
  seats: SeatInfo[]
  fare: number
  selectedSeats: number[]
  onToggleSeat: (seatNumber: number, gender?: 'Male' | 'Female') => void
  maxSeats?: number
}

export default function BusSeatMap({
  capacity = 48,
  seats,
  fare,
  selectedSeats,
  onToggleSeat,
  maxSeats = 5,
}: Props) {
  const [activeGenderPopover, setActiveGenderPopover] = useState<number | null>(null)

  // Map seatNumber -> SeatInfo
  const seatMap = useMemo(() => {
    const map = new Map<number, SeatInfo>()
    for (const s of seats) {
      map.set(s.seatNumber, s)
    }
    return map
  }, [seats])

  const handleSeatClick = (seatNum: number) => {
    const info = seatMap.get(seatNum)
    if (info && info.status !== 'available') {
      return // Cannot select already taken or reserved seat
    }

    if (selectedSeats.includes(seatNum)) {
      onToggleSeat(seatNum)
      setActiveGenderPopover(null)
      return
    }

    if (selectedSeats.length >= maxSeats) {
      alert(`You can select a maximum of ${maxSeats} seats per booking.`)
      return
    }

    // Open quick gender selection or toggle directly
    setActiveGenderPopover(seatNum)
  }

  const confirmSeatWithGender = (seatNum: number, gender: 'Male' | 'Female') => {
    onToggleSeat(seatNum, gender)
    setActiveGenderPopover(null)
  }

  // Calculate rows for 2+2 layout:
  // Usually 4 seats per row (A, B on left; C, D on right), and back row has 5 seats.
  const rowsCount = Math.ceil((capacity - 5) / 4)

  const rows = useMemo(() => {
    const result: { left: number[]; right: number[] }[] = []
    let currentSeat = 1

    for (let r = 0; r < rowsCount; r++) {
      const left: number[] = []
      const right: number[] = []

      if (currentSeat <= capacity - 5) left.push(currentSeat++)
      if (currentSeat <= capacity - 5) left.push(currentSeat++)
      if (currentSeat <= capacity - 5) right.push(currentSeat++)
      if (currentSeat <= capacity - 5) right.push(currentSeat++)

      result.push({ left, right })
    }

    return result
  }, [rowsCount, capacity])

  // Back row seats
  const backRowSeats = useMemo(() => {
    const list: number[] = []
    for (let i = capacity - 4; i <= capacity; i++) {
      if (i > 0) list.push(i)
    }
    return list
  }, [capacity])

  const renderSeat = (seatNum: number) => {
    const info = seatMap.get(seatNum)
    const isSelected = selectedSeats.includes(seatNum)
    const isOccupied = info?.status === 'occupied'
    const isReserved = info?.status === 'reserved'
    const isFemale = info?.gender === 'Female'

    let bgClass = 'bg-white border-gray-300 text-gray-700 hover:border-red-500 hover:bg-red-50/40 cursor-pointer'
    let title = `Seat #${seatNum} · Available (${fare.toLocaleString()} RWF)`

    if (isSelected) {
      bgClass = 'bg-red-600 border-red-600 text-white shadow-md shadow-red-600/30 font-bold scale-105 cursor-pointer'
      title = `Seat #${seatNum} · Selected`
    } else if (isOccupied) {
      if (isFemale) {
        bgClass = 'bg-pink-100 border-pink-300 text-pink-700 cursor-not-allowed opacity-90'
        title = `Seat #${seatNum} · Booked (Female)`
      } else {
        bgClass = 'bg-blue-100 border-blue-300 text-blue-700 cursor-not-allowed opacity-90'
        title = `Seat #${seatNum} · Booked (Male)`
      }
    } else if (isReserved) {
      bgClass = 'bg-amber-100 border-amber-300 text-amber-800 cursor-not-allowed opacity-80'
      title = `Seat #${seatNum} · Held in Reservation`
    }

    return (
      <div key={seatNum} className="relative group">
        <button
          type="button"
          onClick={() => handleSeatClick(seatNum)}
          disabled={isOccupied || isReserved}
          title={title}
          className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl border-2 flex flex-col items-center justify-center transition-all duration-150 relative ${bgClass}`}
        >
          {/* Seat Headrest indicator */}
          <div
            className={`w-5 h-1 rounded-full mb-0.5 ${
              isSelected ? 'bg-white/70' : isOccupied || isReserved ? 'bg-current opacity-40' : 'bg-gray-300'
            }`}
          />
          <span className="text-[11px] font-black leading-none">{seatNum}</span>

          {/* Gender badge if occupied */}
          {isOccupied && (
            <span className="text-[8px] font-bold mt-0.5">
              {isFemale ? 'F' : 'M'}
            </span>
          )}
          {isSelected && (
            <Check size={10} className="stroke-[3] mt-0.5" />
          )}
        </button>

        {/* Gender Choice Popover (Obilet Signature!) */}
        {activeGenderPopover === seatNum && (
          <div className="absolute left-1/2 -translate-x-1/2 -top-20 z-30 bg-white border border-gray-200 rounded-2xl shadow-xl p-2 flex items-center gap-1.5 animate-in fade-in zoom-in-90 duration-150">
            <button
              type="button"
              onClick={() => confirmSeatWithGender(seatNum, 'Male')}
              className="px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <User size={12} className="text-blue-600" />
              <span>Male</span>
            </button>
            <button
              type="button"
              onClick={() => confirmSeatWithGender(seatNum, 'Female')}
              className="px-2.5 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <User size={12} className="text-pink-600" />
              <span>Female</span>
            </button>
          </div>
        )}
      </div>
    )
  }

  return (
    <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-7 shadow-sm space-y-6">
      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-gray-100 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-lg border-2 border-gray-300 bg-white" />
            <span className="text-gray-600 font-medium">Available</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-lg bg-red-600 flex items-center justify-center text-white">
              <Check size={12} />
            </div>
            <span className="text-gray-600 font-medium">Selected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-lg bg-blue-100 border border-blue-300 text-blue-700 flex items-center justify-center text-[10px] font-bold">
              M
            </div>
            <span className="text-gray-600 font-medium">Sold (Male)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-lg bg-pink-100 border border-pink-300 text-pink-700 flex items-center justify-center text-[10px] font-bold">
              F
            </div>
            <span className="text-gray-600 font-medium">Sold (Female)</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded-lg bg-amber-100 border border-amber-300" />
            <span className="text-gray-600 font-medium">Reserved</span>
          </div>
        </div>

        <div className="text-xs text-gray-500 font-semibold bg-gray-50 px-3 py-1.5 rounded-full">
          Fare: <span className="text-red-600 font-bold">{fare.toLocaleString()} RWF</span> / seat
        </div>
      </div>

      {/* Bus Graphic Container */}
      <div className="max-w-md mx-auto bg-slate-50/80 rounded-3xl border-2 border-slate-200/80 p-5 shadow-inner">
        {/* Front of Bus (Steering Wheel, Driver Area, Front Door) */}
        <div className="flex items-center justify-between pb-5 mb-4 border-b border-dashed border-slate-300 px-2">
          {/* Driver Cabin */}
          <div className="flex items-center gap-2 bg-slate-200/80 px-3 py-1.5 rounded-2xl border border-slate-300">
            <Disc size={22} className="text-slate-700 animate-spin-slow" />
            <span className="text-[10px] font-bold text-slate-700 uppercase tracking-wider">Driver Cabin</span>
          </div>

          <div className="text-[10px] font-black tracking-widest uppercase text-slate-400">
            FRONT / GUHAGARARA
          </div>

          {/* Passenger Entrance Door */}
          <div className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200 flex items-center gap-1">
            <span>Door</span>
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          </div>
        </div>

        {/* Seat Rows Grid */}
        <div className="space-y-2.5">
          {rows.map((row, idx) => (
            <div key={idx} className="flex items-center justify-between gap-4">
              {/* Left 2 seats */}
              <div className="flex items-center gap-2">
                {row.left.map(s => renderSeat(s))}
              </div>

              {/* Central Aisle */}
              <div className="flex-1 flex items-center justify-center">
                <span className="text-[9px] font-bold tracking-widest text-slate-300 uppercase select-none">
                  AISLE
                </span>
              </div>

              {/* Right 2 seats */}
              <div className="flex items-center gap-2">
                {row.right.map(s => renderSeat(s))}
              </div>
            </div>
          ))}

          {/* Back Row (5 seats across) */}
          {backRowSeats.length > 0 && (
            <div className="pt-2 border-t border-slate-200 mt-3">
              <div className="flex items-center justify-between gap-1 sm:gap-2">
                {backRowSeats.map(s => renderSeat(s))}
              </div>
            </div>
          )}
        </div>

        {/* Back of Bus */}
        <div className="mt-4 pt-3 text-center border-t border-dashed border-slate-300">
          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">
            REAR OF BUS / INYUMA
          </span>
        </div>
      </div>

      {/* Selected Seats Summary Bar */}
      <div className="bg-gradient-to-r from-[#0A2558] to-[#153e8a] rounded-2xl p-4 text-white flex flex-wrap items-center justify-between gap-4 shadow-lg shadow-[#0A2558]/15">
        <div className="space-y-1">
          <div className="text-xs text-blue-200 font-medium">
            {selectedSeats.length > 0 ? (
              <span>
                Selected Seats: <strong className="text-white font-mono text-sm">#{selectedSeats.sort((a, b) => a - b).join(', #')}</strong> ({selectedSeats.length} {selectedSeats.length === 1 ? 'seat' : 'seats'})
              </span>
            ) : (
              <span className="text-blue-200/80">Click on any green/white seat above to select.</span>
            )}
          </div>
          <div className="text-xs text-blue-300/80 flex items-center gap-1.5">
            <Info size={13} />
            <span>Gender preference can be specified for passenger comfort.</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-[10px] text-blue-200 uppercase tracking-wider font-bold">Total Fare</div>
            <div className="text-xl font-black text-white font-mono">
              {(selectedSeats.length * fare).toLocaleString()} <span className="text-xs font-normal">RWF</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
