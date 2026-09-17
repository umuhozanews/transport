import { Router, type Request, type Response, type NextFunction } from 'express'
import crypto from 'node:crypto'
import { prisma } from '../lib/prisma.js'
import { writeAudit } from '../lib/helpers.js'
import { requireAuth, type AuthRequest } from '../middleware/auth.js'
import { verifyToken } from '../lib/auth.js'

const router = Router()

// Helper to safely extract string params
function paramStr(val: string | string[] | undefined): string {
  if (!val) return ''
  return Array.isArray(val) ? val[0] : val
}

// Optional auth helper: populates req.user if token is present, continues otherwise
async function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (header?.startsWith('Bearer ')) {
    try {
      const payload = verifyToken(header.slice(7))
      const user = await prisma.user.findUnique({
        where: { id: payload.userId },
        include: { captain: true },
      })
      if (user) {
        req.user = {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          title: user.title,
          captainId: user.captainId,
          captainName: user.captain?.name,
        }
      }
    } catch {
      // ignore
    }
  }
  next()
}

// Scheduled departures per day
const DAILY_SCHEDULES = [
  { time: '06:30', name: 'Morning Dawn Express', shift: 'Morning' },
  { time: '08:00', name: 'Executive Morning Coach', shift: 'Morning' },
  { time: '09:30', name: 'Horizon Business Shuttle', shift: 'Morning' },
  { time: '11:00', name: 'Mid-Day Regional Express', shift: 'Afternoon' },
  { time: '12:30', name: 'Lunch Express', shift: 'Afternoon' },
  { time: '14:00', name: 'Afternoon Intercity Coach', shift: 'Afternoon' },
  { time: '15:30', name: 'Premier Afternoon Shuttle', shift: 'Afternoon' },
  { time: '17:00', name: 'Sunset Express', shift: 'Evening' },
  { time: '18:30', name: 'Evening Commuter VIP', shift: 'Evening' },
  { time: '20:00', name: 'Horizon Nightliner', shift: 'Night' },
]

function addMinutes(timeStr: string, minsToAdd: number): string {
  const [h, m] = timeStr.split(':').map(Number)
  const total = h * 60 + m + minsToAdd
  const newH = Math.floor(total / 60) % 24
  const newM = total % 60
  return `${String(newH).padStart(2, '0')}:${String(newM).padStart(2, '0')}`
}

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h ${m > 0 ? `${m}m` : ''}` : `${m}m`
}

// Deterministic baseline occupied seats for realistic Obilet experience
function getDeterministicOccupiedSeats(tripSeed: string, capacity: number): Map<number, { gender: 'Male' | 'Female'; status: 'sold' }> {
  const map = new Map<number, { gender: 'Male' | 'Female'; status: 'sold' }>()
  let hash = 0
  for (let i = 0; i < tripSeed.length; i++) {
    hash = (hash * 31 + tripSeed.charCodeAt(i)) >>> 0
  }

  // Pre-book between 15% and 35% of seats
  const count = Math.floor(capacity * 0.22) + (hash % 6)
  for (let i = 1; i <= count; i++) {
    const seatNum = ((hash + i * 7) % capacity) + 1
    if (!map.has(seatNum)) {
      const gender = (hash + i) % 2 === 0 ? 'Male' : 'Female'
      map.set(seatNum, { gender, status: 'sold' })
    }
  }
  return map
}

// Expire outdated reservations helper
async function cleanExpiredReservations() {
  const now = new Date()
  await prisma.ticket.updateMany({
    where: {
      status: 'Reserved',
      reservedUntil: { lt: now },
    },
    data: {
      status: 'Cancelled',
      cancelledAt: now,
    },
  })
}

// 1. GET /trips - Search trips (Supports Bidirectional Outbound & Return!)
router.get('/trips', async (req: Request, res: Response) => {
  try {
    await cleanExpiredReservations()

    const fromQuery = String(req.query.from || '').trim().toLowerCase()
    const toQuery = String(req.query.to || '').trim().toLowerCase()
    const dateQuery = String(req.query.date || new Date().toISOString().slice(0, 10)).trim()

    // Fetch all active routes with assigned buses and captains
    const routes = await prisma.route.findMany({
      where: { status: 'Active' },
      include: {
        buses: { where: { status: { in: ['Active', 'InService'] } } },
        captains: { where: { status: 'OnDuty' } },
        routeStops: { orderBy: { order: 'asc' } },
      },
    })

    // Get all active tickets for this date to count booked seats
    const existingTickets = await prisma.ticket.findMany({
      where: {
        departureDate: dateQuery,
        status: { in: ['Confirmed', 'Reserved', 'CheckedIn'] },
      },
      select: {
        routeNumber: true,
        fromCity: true,
        toCity: true,
        departureTime: true,
        seatNumbers: true,
        passengerGender: true,
        status: true,
      },
    })

    const trips: any[] = []

    for (const route of routes) {
      const durationMins = Math.max(45, Math.round((route.distance / 55) * 60))
      const assignedBus = route.buses[0] || {
        id: `bus-default-${route.number}`,
        regNumber: `RAD ${100 + Number(route.number.replace(/\D/g, '') || 1)} A`,
        model: 'Yutong ZK6122 Luxury Coach',
        capacity: 48,
        type: 'AC Luxury Coach',
      }
      const assignedCaptain = route.captains[0] || {
        name: 'Jean Paul Habimana',
        rating: 4.8,
        phone: '+250 788 111 001',
      }

      // Generate both Outbound and Return journeys for this corridor
      const directions = [
        {
          dir: 'OUT',
          from: route.from,
          to: route.to,
          stops: route.routeStops,
        },
        {
          dir: 'RET',
          from: route.to,
          to: route.from,
          stops: [...route.routeStops].reverse().map((s, idx) => ({ ...s, order: idx })),
        },
      ]

      for (const d of directions) {
        // Filter based on fromQuery and toQuery
        if (fromQuery && !d.from.toLowerCase().includes(fromQuery) && !d.stops.some(s => s.name.toLowerCase().includes(fromQuery))) {
          continue
        }
        if (toQuery && !d.to.toLowerCase().includes(toQuery) && !d.stops.some(s => s.name.toLowerCase().includes(toQuery))) {
          continue
        }

        for (const schedule of DAILY_SCHEDULES) {
          const tripId = `${route.number}_${d.dir}_${dateQuery}_${schedule.time.replace(':', '')}`
          const arrivalTime = addMinutes(schedule.time, durationMins)

          // Filter tickets for this specific departure & direction
          const depTickets = existingTickets.filter(
            t => t.routeNumber === route.number &&
                 t.departureTime === schedule.time &&
                 t.fromCity.toLowerCase() === d.from.toLowerCase() &&
                 t.toCity.toLowerCase() === d.to.toLowerCase()
          )

          // Deterministic baseline seats
          const deterministicOccupied = getDeterministicOccupiedSeats(tripId, assignedBus.capacity)

          // User DB booked seats
          const bookedSeatNumbers = new Set<number>()
          for (const t of depTickets) {
            const seats = t.seatNumbers.split(',').map(s => Number(s.trim())).filter(Boolean)
            seats.forEach(s => bookedSeatNumbers.add(s))
          }

          for (const s of deterministicOccupied.keys()) {
            bookedSeatNumbers.add(s)
          }

          const totalBooked = bookedSeatNumbers.size
          const availableSeats = Math.max(0, assignedBus.capacity - totalBooked)

          trips.push({
            tripId,
            routeNumber: route.number,
            direction: d.dir,
            from: d.from,
            to: d.to,
            departureDate: dateQuery,
            departureTime: schedule.time,
            arrivalTime,
            duration: formatDuration(durationMins),
            durationMinutes: durationMins,
            distanceKm: route.distance,
            fare: route.fare,
            scheduleName: schedule.name,
            shift: schedule.shift,
            operator: 'HORIZON EXPRESS',
            bus: {
              regNumber: assignedBus.regNumber,
              model: assignedBus.model,
              capacity: assignedBus.capacity,
              type: assignedBus.type,
              features: [
                '4G Free Wi-Fi',
                'Climate AC Control',
                'USB Charging Port',
                'Reclining Seats 2+2',
                '20kg Luggage Allowance',
                'Emergency First Aid',
              ],
            },
            captain: {
              name: assignedCaptain.name,
              rating: assignedCaptain.rating,
            },
            availableSeats,
            totalSeats: assignedBus.capacity,
            stops: d.stops.map(s => ({
              name: s.name,
              latitude: s.latitude,
              longitude: s.longitude,
              order: s.order,
            })),
          })
        }
      }
    }

    res.json({
      date: dateQuery,
      totalTrips: trips.length,
      trips,
    })
  } catch (error) {
    console.error('Error fetching trips:', error)
    res.status(500).json({ error: 'Failed to retrieve available trips.' })
  }
})

// 2. GET /trips/:tripId/seats - Get seat layout and occupied seats
router.get('/trips/:tripId/seats', async (req: Request, res: Response) => {
  try {
    await cleanExpiredReservations()
    const tripId = paramStr(req.params.tripId)
    
    // Support both format: ROUTE_DIR_DATE_TIME and legacy ROUTE-DATE-TIME
    let routeNumber = ''
    let departureDate = ''
    let departureTime = ''
    let fromCity = ''
    let toCity = ''

    if (tripId.includes('_')) {
      const parts = tripId.split('_')
      routeNumber = parts[0]
      const dir = parts[1]
      departureDate = parts[2]
      const rawTime = parts[3] || '0800'
      departureTime = `${rawTime.slice(0, 2)}:${rawTime.slice(2, 4)}`

      const routeRec = await prisma.route.findUnique({ where: { number: routeNumber } })
      if (routeRec) {
        fromCity = dir === 'RET' ? routeRec.to : routeRec.from
        toCity = dir === 'RET' ? routeRec.from : routeRec.to
      }
    } else {
      const parts = tripId.split('-')
      routeNumber = parts[0]
      departureDate = `${parts[1]}-${parts[2]}-${parts[3]}`
      const rawTime = parts[4] || '0800'
      departureTime = `${rawTime.slice(0, 2)}:${rawTime.slice(2, 4)}`
    }

    const route = await prisma.route.findUnique({
      where: { number: routeNumber },
      include: {
        buses: { where: { status: { in: ['Active', 'InService'] } } },
      },
    })

    const capacity = route?.buses[0]?.capacity || 48
    const deterministic = getDeterministicOccupiedSeats(tripId, capacity)

    // Query matching real DB tickets for this trip
    const whereClause: any = {
      routeNumber,
      departureDate,
      departureTime,
      status: { in: ['Confirmed', 'Reserved', 'CheckedIn'] },
    }
    if (fromCity && toCity) {
      whereClause.fromCity = fromCity
      whereClause.toCity = toCity
    }

    const realTickets = await prisma.ticket.findMany({ where: whereClause })

    const seatsState: Record<number, {
      seatNumber: number
      status: 'available' | 'occupied' | 'reserved'
      gender?: 'Male' | 'Female'
      passengerName?: string
      pnr?: string
    }> = {}

    // Initialize all seats as available
    for (let i = 1; i <= capacity; i++) {
      seatsState[i] = {
        seatNumber: i,
        status: 'available',
      }
    }

    // Apply deterministic baseline seats
    for (const [seatNum, info] of deterministic.entries()) {
      if (seatsState[seatNum]) {
        seatsState[seatNum] = {
          seatNumber: seatNum,
          status: 'occupied',
          gender: info.gender,
        }
      }
    }

    // Overlay real tickets from database
    for (const t of realTickets) {
      const seats = t.seatNumbers.split(',').map(s => Number(s.trim())).filter(Boolean)
      for (const seatNum of seats) {
        if (seatsState[seatNum]) {
          seatsState[seatNum] = {
            seatNumber: seatNum,
            status: t.status === 'Reserved' ? 'reserved' : 'occupied',
            gender: (t.passengerGender as 'Male' | 'Female') || 'Male',
            passengerName: t.passengerName,
            pnr: t.pnr,
          }
        }
      }
    }

    res.json({
      tripId,
      routeNumber,
      departureDate,
      departureTime,
      capacity,
      fare: route?.fare || 2000,
      seats: Object.values(seatsState),
    })
  } catch (error) {
    console.error('Error fetching seats:', error)
    res.status(500).json({ error: 'Failed to retrieve seat map.' })
  }
})

// 3. POST /book - Purchase or Reserve a Ticket
router.post('/book', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    await cleanExpiredReservations()

    const {
      routeNumber,
      fromCity,
      toCity,
      departureDate,
      departureTime,
      arrivalTime,
      busPlate,
      busModel,
      captainName,
      seatNumbers,
      passengerName,
      passengerPhone,
      passengerEmail,
      passengerGender,
      passengerIdNumber,
      boardingStop,
      dropoffStop,
      unitPrice,
      paymentMethod = 'MoMo',
      bookingType = 'Purchase', // 'Purchase' | 'Reservation'
    } = req.body

    // Input validation
    if (!routeNumber || !fromCity || !toCity || !departureDate || !departureTime || !passengerName?.trim() || !passengerPhone?.trim() || !seatNumbers?.length) {
      return res.status(400).json({ error: 'Missing required booking fields (Route, Cities, Date, Time, Passenger Name, Phone, and Seats).' })
    }

    if (passengerName.trim().length < 2) {
      return res.status(400).json({ error: 'Passenger name must be at least 2 characters.' })
    }

    if (passengerPhone.trim().replace(/\s+/g, '').length < 8) {
      return res.status(400).json({ error: 'Please provide a valid contact phone number.' })
    }

    // Deduplicate and validate seat numbers
    const rawSeats = Array.isArray(seatNumbers)
      ? seatNumbers.map(s => Number(s))
      : String(seatNumbers).split(',').map(s => Number(s.trim())).filter(n => !isNaN(n))

    const uniqueSeats = Array.from(new Set(rawSeats)).filter(s => s > 0 && s <= 65)

    if (uniqueSeats.length === 0) {
      return res.status(400).json({ error: 'Please select at least one valid seat number (1–60).' })
    }

    // Check conflict with existing active tickets in DB for this journey
    const existing = await prisma.ticket.findMany({
      where: {
        routeNumber,
        fromCity,
        toCity,
        departureDate,
        departureTime,
        status: { in: ['Confirmed', 'Reserved', 'CheckedIn'] },
      },
    })

    for (const ex of existing) {
      const exSeats = ex.seatNumbers.split(',').map(s => Number(s.trim()))
      const overlap = uniqueSeats.filter(s => exSeats.includes(s))
      if (overlap.length > 0) {
        return res.status(409).json({
          error: `Seat(s) ${overlap.join(', ')} have already been booked or reserved. Please choose another seat.`,
        })
      }
    }

    // Check conflict with deterministic baseline seats
    const tripId = `${routeNumber}_${departureDate}_${departureTime.replace(':', '')}`
    const deterministic = getDeterministicOccupiedSeats(tripId, 48)
    for (const s of uniqueSeats) {
      if (deterministic.has(s)) {
        return res.status(409).json({
          error: `Seat ${s} is already occupied. Please select an available seat.`,
        })
      }
    }

    const seatsCount = uniqueSeats.length
    const totalAmount = Number(unitPrice || 2000) * seatsCount
    const formattedSeatNumbers = uniqueSeats.sort((a, b) => a - b).join(', ')

    // Generate unique PNR (e.g. HZ-948214)
    const randomHex = crypto.randomBytes(3).toString('hex').toUpperCase()
    const pnr = `HZ-${randomHex}`

    const isReservation = bookingType === 'Reservation'
    const status = isReservation ? 'Reserved' : 'Confirmed'
    const reservedUntil = isReservation ? new Date(Date.now() + 30 * 60 * 1000) : null
    const paidAt = isReservation ? null : new Date()

    // Find route and bus references if available
    const route = await prisma.route.findUnique({ where: { number: routeNumber } })
    const bus = busPlate ? await prisma.bus.findUnique({ where: { regNumber: busPlate } }) : null

    // QR Code data payload
    const qrData = JSON.stringify({
      pnr,
      operator: 'HORIZON EXPRESS',
      passenger: passengerName.trim(),
      phone: passengerPhone.trim(),
      route: `${fromCity} → ${toCity} (${routeNumber})`,
      date: departureDate,
      time: departureTime,
      seats: formattedSeatNumbers,
      amount: totalAmount,
      status,
      v: '1.0',
    })

    const ticket = await prisma.ticket.create({
      data: {
        pnr,
        routeId: route?.id,
        routeNumber,
        fromCity,
        toCity,
        departureDate,
        departureTime,
        arrivalTime,
        busId: bus?.id,
        busPlate: busPlate || 'RAD 101 A',
        busModel: busModel || 'Yutong Luxury Coach',
        captainName: captainName || 'Jean Paul Habimana',
        seatNumbers: formattedSeatNumbers,
        seatsCount,
        passengerName: passengerName.trim(),
        passengerPhone: passengerPhone.trim(),
        passengerEmail: passengerEmail?.trim() || null,
        passengerGender: passengerGender || 'Male',
        passengerIdNumber: passengerIdNumber?.trim() || null,
        boardingStop: boardingStop || fromCity,
        dropoffStop: dropoffStop || toCity,
        unitPrice: Number(unitPrice || 2000),
        totalAmount,
        paymentMethod: paymentMethod as any,
        bookingType,
        status,
        reservedUntil,
        paidAt,
        qrCodeData: qrData,
        createdById: req.user?.id,
      },
    })

    // If purchased immediately, record a Transaction in DB
    if (!isReservation) {
      await prisma.transaction.create({
        data: {
          routeId: route?.id,
          routeNumber,
          from: fromCity,
          to: toCity,
          captainName: captainName || 'Jean Paul Habimana',
          date: new Date(),
          amount: totalAmount,
          method: paymentMethod as any,
          status: 'Success',
          passengers: seatsCount,
        },
      })
    }

    // Write audit log
    const userName = req.user?.name || `Passenger (${passengerPhone})`
    await writeAudit(
      userName,
      'Created',
      'Ticket',
      `${isReservation ? 'Reserved' : 'Issued'} ticket ${pnr} for ${passengerName} (${seatsCount} seats: ${formattedSeatNumbers}) on ${routeNumber} - ${totalAmount} RWF`,
    )

    res.status(201).json(ticket)
  } catch (error) {
    console.error('Error creating ticket:', error)
    res.status(500).json({ error: 'Failed to complete ticket booking.' })
  }
})

// 4. GET /lookup - Lookup booking by PNR or phone
router.get('/lookup', async (req: Request, res: Response) => {
  try {
    await cleanExpiredReservations()
    const pnrQuery = String(req.query.pnr || '').trim().toUpperCase()
    const phoneQuery = String(req.query.phone || '').trim().replace(/\s+/g, '')

    if (!pnrQuery && !phoneQuery) {
      return res.status(400).json({ error: 'Provide a PNR reference code or Phone number to look up tickets.' })
    }

    const whereClause: any = {}
    if (pnrQuery) {
      whereClause.pnr = pnrQuery
    } else if (phoneQuery) {
      whereClause.passengerPhone = { contains: phoneQuery }
    }

    const tickets = await prisma.ticket.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
    })

    res.json(tickets)
  } catch (error) {
    console.error('Error looking up ticket:', error)
    res.status(500).json({ error: 'Failed to look up ticket.' })
  }
})

// 5. GET / - List all tickets (authenticated staff)
router.get('/', requireAuth, async (req: Request, res: Response) => {
  try {
    await cleanExpiredReservations()
    const status = req.query.status ? String(req.query.status) : undefined
    const search = req.query.search ? String(req.query.search).trim() : undefined
    const date = req.query.date ? String(req.query.date).trim() : undefined

    const where: any = {}
    if (status && status !== 'All') {
      where.status = status
    }
    if (date) {
      where.departureDate = date
    }
    if (search) {
      where.OR = [
        { pnr: { contains: search } },
        { passengerName: { contains: search } },
        { passengerPhone: { contains: search } },
        { routeNumber: { contains: search } },
      ]
    }

    const tickets = await prisma.ticket.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: 100,
    })

    res.json(tickets)
  } catch (error) {
    console.error('Error listing tickets:', error)
    res.status(500).json({ error: 'Failed to retrieve tickets.' })
  }
})

// 6. POST /:id/confirm-payment - Pay for a reserved ticket
router.post('/:id/confirm-payment', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    await cleanExpiredReservations()
    const id = paramStr(req.params.id)
    const { paymentMethod = 'MoMo' } = req.body

    const ticket = await prisma.ticket.findUnique({ where: { id } })
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket reservation not found.' })
    }

    if (ticket.status !== 'Reserved') {
      return res.status(400).json({ error: `Cannot pay for ticket with status "${ticket.status}".` })
    }

    // Verify hold deadline has not expired
    if (ticket.reservedUntil && new Date(ticket.reservedUntil) < new Date()) {
      await prisma.ticket.update({
        where: { id },
        data: { status: 'Cancelled', cancelledAt: new Date() },
      })
      return res.status(400).json({ error: 'This seat reservation has expired. The seats have been released.' })
    }

    const updated = await prisma.ticket.update({
      where: { id },
      data: {
        status: 'Confirmed',
        paymentMethod: paymentMethod as any,
        paidAt: new Date(),
        reservedUntil: null,
      },
    })

    // Create transaction record in DB
    await prisma.transaction.create({
      data: {
        routeId: ticket.routeId,
        routeNumber: ticket.routeNumber,
        from: ticket.fromCity,
        to: ticket.toCity,
        captainName: ticket.captainName || 'Jean Paul Habimana',
        date: new Date(),
        amount: ticket.totalAmount,
        method: paymentMethod as any,
        status: 'Success',
        passengers: ticket.seatsCount,
      },
    })

    const actor = req.user?.name || `Passenger (${ticket.passengerPhone})`
    await writeAudit(
      actor,
      'Updated',
      'Ticket',
      `Payment confirmed for reserved ticket ${ticket.pnr} (${ticket.totalAmount} RWF via ${paymentMethod})`,
    )

    res.json(updated)
  } catch (error) {
    console.error('Error confirming payment:', error)
    res.status(500).json({ error: 'Failed to confirm reservation payment.' })
  }
})

// 7. POST /:id/cancel - Cancel ticket or reservation
router.post('/:id/cancel', optionalAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = paramStr(req.params.id)
    const ticket = await prisma.ticket.findUnique({ where: { id } })
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found.' })
    }

    if (ticket.status === 'Cancelled') {
      return res.status(400).json({ error: 'Ticket is already cancelled.' })
    }

    if (ticket.status === 'CheckedIn') {
      return res.status(400).json({ error: 'Cannot cancel a ticket that has already checked in.' })
    }

    const updated = await prisma.ticket.update({
      where: { id },
      data: {
        status: 'Cancelled',
        cancelledAt: new Date(),
      },
    })

    const actor = req.user?.name || `Passenger (${ticket.passengerPhone})`
    await writeAudit(
      actor,
      'Deleted',
      'Ticket',
      `Cancelled ticket/reservation ${ticket.pnr} for ${ticket.passengerName}`,
    )

    res.json(updated)
  } catch (error) {
    console.error('Error cancelling ticket:', error)
    res.status(500).json({ error: 'Failed to cancel ticket.' })
  }
})

// 8. POST /:id/checkin - Boarding QR check-in
router.post('/:id/checkin', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const id = paramStr(req.params.id)
    const ticket = await prisma.ticket.findUnique({ where: { id } })
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found.' })
    }

    if (ticket.status !== 'Confirmed') {
      return res.status(400).json({ error: `Cannot check in ticket with status: ${ticket.status}` })
    }

    const updated = await prisma.ticket.update({
      where: { id },
      data: {
        status: 'CheckedIn',
        checkedInAt: new Date(),
      },
    })

    await writeAudit(
      req.user!.name,
      'Updated',
      'Ticket',
      `Passenger ${ticket.passengerName} checked in with ticket ${ticket.pnr}`,
    )

    res.json(updated)
  } catch (error) {
    console.error('Error checking in ticket:', error)
    res.status(500).json({ error: 'Failed to process ticket check-in.' })
  }
})

export default router
