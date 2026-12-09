import { useState, useEffect } from 'react'
import { Clock, BusFront, ChevronDown, Trash2, Check, AlertCircle, Minus } from 'lucide-react'
import { useApp } from '../store/AppContext'
import type { AttendanceRecord } from '../types'

type MarkStatus = 'Present' | 'Late' | 'Absent'

const STATUS_STYLE: Record<MarkStatus, string> = {
  Present: 'bg-green-50 text-green-700 border-green-100',
  Late:    'bg-amber-50 text-amber-700 border-amber-100',
  Absent:  'bg-red-50 text-red-700 border-red-100',
}
const STATUS_DOT: Record<MarkStatus, string> = {
  Present: 'bg-green-500',
  Late:    'bg-amber-400',
  Absent:  'bg-red-400',
}

function initials(name: string) {
  return name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
}

export default function Attendance() {
  const { captains, buses, attendance, addAttendance, updateAttendance, removeAttendance, refreshAttendance } = useApp()
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [savingId, setSavingId] = useState<string | null>(null)
  const [busDropdown, setBusDropdown] = useState<string | null>(null)

  useEffect(() => {
    refreshAttendance(selectedDate)
  }, [selectedDate])

  const today = new Date().toISOString().slice(0, 10)
  const isToday = selectedDate === today

  const attendanceMap = new Map<string, AttendanceRecord>(
    attendance.map(a => [a.captainName, a])
  )

  const availableBuses = buses.filter(b =>
    b.status === 'Active' || b.status === 'In Service'
  )

  async function markDriver(captainName: string, status: MarkStatus) {
    setSavingId(captainName)
    try {
      const existing = attendanceMap.get(captainName)
      const now = new Date()
      const checkInTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`

      if (existing) {
        await updateAttendance(existing.id, { status })
      } else {
        await addAttendance({
          captainName,
          date: selectedDate,
          checkInTime: status === 'Absent' ? '—' : checkInTime,
          status,
          busAssigned: '—',
        })
      }
    } finally {
      setSavingId(null)
    }
  }

  async function assignBus(captainName: string, regNumber: string) {
    setSavingId(captainName + '_bus')
    setBusDropdown(null)
    try {
      const existing = attendanceMap.get(captainName)
      if (existing) {
        await updateAttendance(existing.id, { busAssigned: regNumber })
      }
    } finally {
      setSavingId(null)
    }
  }

  async function removeRecord(captainName: string) {
    const existing = attendanceMap.get(captainName)
    if (!existing) return
    setSavingId(captainName)
    try {
      await removeAttendance(existing.id)
    } finally {
      setSavingId(null)
    }
  }

  const present  = attendance.filter(a => a.status === 'Present').length
  const late     = attendance.filter(a => a.status === 'Late').length
  const absent   = attendance.filter(a => a.status === 'Absent').length
  const unrecorded = captains.length - attendance.length
  const inGarage = buses.filter(b => b.status === 'Maintenance').length

  return (
    <div className="space-y-3 pb-6">

      {/* Header */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-extrabold text-gray-900">Attendance</h2>
          <p className="text-xs text-gray-400 mt-0.5">Record driver arrivals and assign buses</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="text-sm border border-gray-200 rounded-xl px-3 py-1.5 bg-white text-gray-700 focus:outline-none focus:ring-2 focus:ring-red-200"
          />
          {!isToday && (
            <button onClick={() => setSelectedDate(today)}
              className="text-xs font-semibold px-3 py-1.5 bg-red-50 text-red-600 rounded-xl border border-red-100 hover:bg-red-100 transition">
              Today
            </button>
          )}
        </div>
      </div>

      {/* Summary strip */}
      <div className="grid grid-cols-5 gap-2">
        {[
          { label: 'Present',    value: present,    color: 'text-green-600', bg: 'bg-green-50' },
          { label: 'Late',       value: late,        color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Absent',     value: absent,      color: 'text-red-600',   bg: 'bg-red-50' },
          { label: 'Pending',    value: unrecorded,  color: 'text-gray-500',  bg: 'bg-gray-50' },
          { label: 'In Garage',  value: inGarage,    color: 'text-blue-600',  bg: 'bg-blue-50' },
        ].map(s => (
          <div key={s.label} className={`${s.bg} rounded-2xl p-2.5 text-center`}>
            <p className={`text-lg font-extrabold ${s.color}`}>{s.value}</p>
            <p className="text-[9px] text-gray-400 font-medium leading-tight">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Driver list */}
      <div className="bg-white rounded-2xl shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-50">
          <p className="text-sm font-bold text-gray-800">All Drivers ({captains.length})</p>
        </div>
        <div className="divide-y divide-gray-50">
          {captains.map(captain => {
            const record = attendanceMap.get(captain.name)
            const isSaving = savingId === captain.name || savingId === captain.name + '_bus'
            const recordedStatus = record?.status as MarkStatus | undefined

            return (
              <div key={captain.id} className="px-4 py-3">
                <div className="flex items-center gap-3">
                  {/* Avatar */}
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    recordedStatus === 'Present' ? 'bg-green-100 text-green-700' :
                    recordedStatus === 'Late'    ? 'bg-amber-100 text-amber-700' :
                    recordedStatus === 'Absent'  ? 'bg-red-100 text-red-500'   :
                    'bg-gray-100 text-gray-500'
                  }`}>
                    {initials(captain.name)}
                  </div>

                  {/* Name + status */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-900 leading-tight truncate">{captain.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      {recordedStatus ? (
                        <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border ${STATUS_STYLE[recordedStatus]}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[recordedStatus]}`}/>
                          {recordedStatus}
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-50 text-gray-400 border border-gray-100">
                          <Minus size={8}/> Not recorded
                        </span>
                      )}
                      {record?.checkInTime && record.checkInTime !== '—' && (
                        <span className="flex items-center gap-1 text-[10px] text-gray-400">
                          <Clock size={9}/>{record.checkInTime}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Bus assignment (only if present/late) */}
                  {record && record.status !== 'Absent' && (
                    <div className="relative flex-shrink-0">
                      <button
                        onClick={() => setBusDropdown(busDropdown === captain.name ? null : captain.name)}
                        className="flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-gray-200 bg-gray-50 hover:bg-gray-100 transition text-gray-700"
                        disabled={isSaving}
                      >
                        <BusFront size={12}/>
                        <span className="max-w-[64px] truncate">{record.busAssigned}</span>
                        <ChevronDown size={10}/>
                      </button>
                      {busDropdown === captain.name && (
                        <div className="absolute right-0 top-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-50 min-w-[160px] py-1 max-h-48 overflow-auto">
                          <button onClick={() => assignBus(captain.name, '—')}
                            className="w-full text-left px-3 py-2 text-xs font-medium text-gray-500 hover:bg-gray-50">
                            — Unassigned
                          </button>
                          {availableBuses.map(bus => (
                            <button key={bus.id} onClick={() => assignBus(captain.name, bus.regNumber)}
                              className={`w-full text-left px-3 py-2 text-xs font-medium hover:bg-blue-50 ${
                                record.busAssigned === bus.regNumber ? 'text-blue-600 bg-blue-50' : 'text-gray-700'
                              }`}>
                              {bus.regNumber}
                              <span className="text-gray-400 ml-1">· {bus.model.split(' ')[0]}</span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {!record ? (
                      <>
                        <button onClick={() => markDriver(captain.name, 'Present')}
                          disabled={isSaving}
                          className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-green-600 text-white hover:bg-green-700 active:scale-95 transition disabled:opacity-50">
                          <Check size={11}/> Present
                        </button>
                        <button onClick={() => markDriver(captain.name, 'Late')}
                          disabled={isSaving}
                          className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-amber-500 text-white hover:bg-amber-600 active:scale-95 transition disabled:opacity-50">
                          <Clock size={11}/> Late
                        </button>
                        <button onClick={() => markDriver(captain.name, 'Absent')}
                          disabled={isSaving}
                          className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-xl bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 active:scale-95 transition disabled:opacity-50">
                          <AlertCircle size={11}/> Absent
                        </button>
                      </>
                    ) : (
                      <button onClick={() => removeRecord(captain.name)}
                        disabled={isSaving}
                        className="p-1.5 rounded-xl text-gray-300 hover:text-red-400 hover:bg-red-50 transition">
                        <Trash2 size={13}/>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>

    </div>
  )
}
