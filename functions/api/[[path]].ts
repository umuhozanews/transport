// Cloudflare Pages Edge API for Horizon Express
// Self-contained, ultra-fast serverless edge runtime for Cloudflare

interface User {
  id: string
  name: string
  email: string
  role: 'admin' | 'agent' | 'captain'
  title: string
  passwordHash: string
  station?: string
  captainName?: string
}

interface Route {
  id: string
  number: string
  from: string
  to: string
  distance: number
  fare: number
  stops: number
  busesAssigned: number
  status: 'Active' | 'Inactive'
}

interface RouteStop {
  name: string
  latitude: number
  longitude: number
  order: number
}

interface Bus {
  id: string
  regNumber: string
  model: string
  capacity: number
  type: string
  route: string
  captain: string
  status: string
  lastService: string
  totalKm: number
  latitude?: number
  longitude?: number
  currentStop?: string
  trackingStatus?: string
  stopProgress?: number
}

interface Captain {
  id: string
  name: string
  phone: string
  license: string
  licenseExpiry: string
  busAssigned: string
  route: string
  rating: number
  experience: number
  status: string
  joinDate: string
}

interface Terminal {
  id: string
  name: string
  location: string
  type: string
  status: string
  lastTx: string
  totalToday: number
  accepts: string[]
}

interface Transaction {
  id: string
  route: string
  from: string
  to: string
  captain: string
  date: string
  amount: number
  method: string
  status: string
  passengers: number
}

interface AuditLog {
  id: string
  timestamp: string
  user: string
  action: string
  module: string
  detail: string
}

interface Ticket {
  id: string
  pnr: string
  routeId?: string
  routeNumber: string
  fromCity: string
  toCity: string
  departureDate: string
  departureTime: string
  arrivalTime: string
  busPlate: string
  busModel: string
  captainName: string
  seatNumbers: string
  seatsCount: number
  passengerName: string
  passengerPhone: string
  passengerEmail?: string
  passengerGender: string
  passengerIdNumber?: string
  boardingStop: string
  dropoffStop: string
  unitPrice: number
  totalAmount: number
  paymentMethod: string
  bookingType: string
  status: 'Confirmed' | 'Reserved' | 'Cancelled' | 'CheckedIn'
  reservedUntil?: string
  paidAt?: string
  checkedInAt?: string
  cancelledAt?: string
  qrCodeData: string
  createdAt: string
}

// Initial Database Store
const INITIAL_USERS: User[] = [
  { id: 'usr-1', name: 'Mugisha Eric', email: 'admin@horizon.rw', passwordHash: 'Admin@2024', role: 'admin', title: 'Operations Manager — Head Office', station: 'Nyabugogo, Kigali' },
  { id: 'usr-2', name: 'Keza Aline', email: 'keza@horizon.rw', passwordHash: 'Keza@2024', role: 'agent', title: 'Station Worker — Ticketing', station: 'Nyabugogo, Kigali' },
  { id: 'usr-3', name: 'Irakoze John', email: 'irakoze@horizon.rw', passwordHash: 'John@2024', role: 'agent', title: 'Station Worker — Ticketing', station: 'Musanze Bus Park' },
  { id: 'usr-4', name: 'Jean Paul Habimana', email: 'jp@horizon.rw', passwordHash: 'JP@2024', role: 'captain', title: 'Driver — KL1 (Kigali→Musanze)', captainName: 'Jean Paul Habimana' },
  { id: 'usr-5', name: 'Marie Claire Uwimana', email: 'mc@horizon.rw', passwordHash: 'MC@2024', role: 'captain', title: 'Driver — KL2 (Kigali→Huye)', captainName: 'Marie Claire Uwimana' },
  { id: 'usr-6', name: 'Patrick Niyonzima', email: 'patrick@horizon.rw', passwordHash: 'Pat@2024', role: 'captain', title: 'Driver — KL5 (Kigali→Rwamagana)', captainName: 'Patrick Niyonzima' },
]

const INITIAL_ROUTES: Route[] = [
  { id: 'rt-1', number: 'KL1', from: 'Kigali', to: 'Musanze', distance: 110, fare: 2000, stops: 5, busesAssigned: 1, status: 'Active' },
  { id: 'rt-2', number: 'KL2', from: 'Kigali', to: 'Huye', distance: 134, fare: 2500, stops: 6, busesAssigned: 2, status: 'Active' },
  { id: 'rt-3', number: 'KL3', from: 'Kigali', to: 'Rubavu', distance: 157, fare: 3000, stops: 7, busesAssigned: 1, status: 'Active' },
  { id: 'rt-4', number: 'KL4', from: 'Kigali', to: 'Rusizi', distance: 225, fare: 4000, stops: 9, busesAssigned: 1, status: 'Active' },
  { id: 'rt-5', number: 'KL5', from: 'Kigali', to: 'Rwamagana', distance: 58, fare: 1200, stops: 3, busesAssigned: 1, status: 'Active' },
  { id: 'rt-6', number: 'KL6', from: 'Kigali', to: 'Nyagatare', distance: 108, fare: 2000, stops: 5, busesAssigned: 1, status: 'Active' },
  { id: 'rt-7', number: 'KL7', from: 'Kigali', to: 'Muhanga', distance: 40, fare: 800, stops: 2, busesAssigned: 0, status: 'Active' },
  { id: 'rt-8', number: 'KL8', from: 'Musanze', to: 'Rubavu', distance: 75, fare: 1500, stops: 4, busesAssigned: 0, status: 'Inactive' },
  { id: 'rt-9', number: 'KL9', from: 'Huye', to: 'Rusizi', distance: 93, fare: 1800, stops: 4, busesAssigned: 0, status: 'Inactive' },
]

const ROUTE_STOPS: Record<string, RouteStop[]> = {
  KL1: [
    { name: 'Nyabugogo, Kigali', latitude: -1.9441, longitude: 30.0619, order: 0 },
    { name: 'Kabuye', latitude: -1.8500, longitude: 30.0500, order: 1 },
    { name: 'Rulindo', latitude: -1.7500, longitude: 29.9500, order: 2 },
    { name: 'Gicumbi', latitude: -1.5800, longitude: 30.0700, order: 3 },
    { name: 'Musanze Bus Park', latitude: -1.4992, longitude: 29.6344, order: 4 },
  ],
  KL2: [
    { name: 'Nyabugogo, Kigali', latitude: -1.9441, longitude: 30.0619, order: 0 },
    { name: 'Muhanga', latitude: -2.0764, longitude: 29.7556, order: 1 },
    { name: 'Ruhango', latitude: -2.2300, longitude: 29.7500, order: 2 },
    { name: 'Huye Terminal', latitude: -2.5967, longitude: 29.7378, order: 3 },
  ],
  KL3: [
    { name: 'Nyabugogo, Kigali', latitude: -1.9441, longitude: 30.0619, order: 0 },
    { name: 'Muhanga', latitude: -2.0764, longitude: 29.7556, order: 1 },
    { name: 'Rubavu (Gisenyi)', latitude: -1.6936, longitude: 29.2564, order: 2 },
  ],
  KL4: [
    { name: 'Nyabugogo, Kigali', latitude: -1.9441, longitude: 30.0619, order: 0 },
    { name: 'Huye', latitude: -2.5967, longitude: 29.7378, order: 1 },
    { name: 'Nyamagabe', latitude: -2.4800, longitude: 29.5000, order: 2 },
    { name: 'Rusizi Border', latitude: -2.4833, longitude: 28.9000, order: 3 },
  ],
  KL5: [
    { name: 'Nyabugogo, Kigali', latitude: -1.9441, longitude: 30.0619, order: 0 },
    { name: 'Remera, Kigali', latitude: -1.9600, longitude: 30.1100, order: 1 },
    { name: 'Rwamagana City', latitude: -1.9500, longitude: 30.4333, order: 2 },
  ],
  KL6: [
    { name: 'Nyabugogo, Kigali', latitude: -1.9441, longitude: 30.0619, order: 0 },
    { name: 'Kayonza', latitude: -1.9333, longitude: 30.5000, order: 1 },
    { name: 'Gatsibo', latitude: -1.6000, longitude: 30.4500, order: 2 },
    { name: 'Nyagatare Center', latitude: -1.3000, longitude: 30.3333, order: 3 },
  ],
  KL7: [
    { name: 'Nyabugogo, Kigali', latitude: -1.9441, longitude: 30.0619, order: 0 },
    { name: 'Kamonyi', latitude: -2.0000, longitude: 29.9000, order: 1 },
    { name: 'Muhanga City', latitude: -2.0764, longitude: 29.7556, order: 2 },
  ],
}

const INITIAL_BUSES: Bus[] = [
  { id: 'bus-1', regNumber: 'RAA 001 A', model: 'Yutong ZK6122 Luxury Coach', capacity: 48, type: 'AC Luxury Coach', route: 'KL1', captain: 'Jean Paul Habimana', status: 'Active', lastService: '2024-04-10', totalKm: 82400, latitude: -1.7500, longitude: 29.9500, currentStop: 'Rulindo', trackingStatus: 'OnRoute', stopProgress: 50 },
  { id: 'bus-2', regNumber: 'RAB 234 B', model: 'Higer KLQ6119 Executive', capacity: 48, type: 'AC Coach', route: 'KL2', captain: 'Marie Claire Uwimana', status: 'Active', lastService: '2024-03-25', totalKm: 61500, latitude: -2.2300, longitude: 29.7500, currentStop: 'Ruhango', trackingStatus: 'OnRoute', stopProgress: 65 },
  { id: 'bus-3', regNumber: 'RAC 456 C', model: 'Yutong ZK6122 Luxury Coach', capacity: 46, type: 'AC Coach', route: 'KL3', captain: 'Emmanuel Nsabimana', status: 'Active', lastService: '2024-05-01', totalKm: 47300, latitude: -1.9441, longitude: 30.0619, currentStop: 'Nyabugogo', trackingStatus: 'AtStop', stopProgress: 0 },
  { id: 'bus-4', regNumber: 'RAD 789 D', model: 'Golden Dragon XML6112', capacity: 52, type: 'Standard Intercity', route: 'KL4', captain: 'Celestin Ndayisaba', status: 'Active', lastService: '2024-04-20', totalKm: 120000, latitude: -2.4800, longitude: 29.5000, currentStop: 'Nyamagabe', trackingStatus: 'OnRoute', stopProgress: 75 },
  { id: 'bus-5', regNumber: 'RAE 012 E', model: 'Higer KLQ6119 Executive', capacity: 48, type: 'AC Coach', route: 'KL2', captain: 'Jeannette Mukamana', status: 'Active', lastService: '2024-04-05', totalKm: 75600, latitude: -2.0764, longitude: 29.7556, currentStop: 'Muhanga', trackingStatus: 'OnRoute', stopProgress: 25 },
  { id: 'bus-6', regNumber: 'RAF 345 F', model: 'Yutong ZK6122 Luxury Coach', capacity: 46, type: 'AC Coach', route: 'KL5', captain: 'Patrick Niyonzima', status: 'In Service', lastService: '2024-05-10', totalKm: 36800, latitude: -1.9600, longitude: 30.1100, currentStop: 'Remera', trackingStatus: 'OnRoute', stopProgress: 40 },
  { id: 'bus-7', regNumber: 'RAG 678 G', model: 'Golden Dragon XML6112', capacity: 52, type: 'Standard Intercity', route: 'KL6', captain: 'Alice Mukandayisenga', status: 'Active', lastService: '2024-03-15', totalKm: 58200, latitude: -1.6000, longitude: 30.4500, currentStop: 'Gatsibo', trackingStatus: 'OnRoute', stopProgress: 55 },
  { id: 'bus-8', regNumber: 'RAH 901 H', model: 'Yutong ZK6122 Luxury Coach', capacity: 46, type: 'AC Coach', route: '—', captain: '—', status: 'Maintenance', lastService: '2024-02-28', totalKm: 210000 },
  { id: 'bus-9', regNumber: 'RAI 123 I', model: 'Higer KLQ6119 Executive', capacity: 48, type: 'Standard Intercity', route: '—', captain: '—', status: 'Retired', lastService: '2023-11-10', totalKm: 420000 },
]

const INITIAL_CAPTAINS: Captain[] = [
  { id: 'cap-1', name: 'Jean Paul Habimana', phone: '+250 788 111 001', license: 'RWA-DR-2015-0001', licenseExpiry: '2028-03-10', busAssigned: 'RAA 001 A', route: 'KL1', rating: 4.8, experience: 12, status: 'On Duty', joinDate: '2018-06-01' },
  { id: 'cap-2', name: 'Marie Claire Uwimana', phone: '+250 788 222 002', license: 'RWA-DR-2016-0002', licenseExpiry: '2027-08-22', busAssigned: 'RAB 234 B', route: 'KL2', rating: 4.9, experience: 9, status: 'On Duty', joinDate: '2019-01-15' },
  { id: 'cap-3', name: 'Emmanuel Nsabimana', phone: '+250 788 333 003', license: 'RWA-DR-2017-0003', licenseExpiry: '2026-11-30', busAssigned: 'RAC 456 C', route: 'KL3', rating: 4.7, experience: 7, status: 'On Duty', joinDate: '2020-03-10' },
  { id: 'cap-4', name: 'Celestin Ndayisaba', phone: '+250 788 444 004', license: 'RWA-DR-2014-0004', licenseExpiry: '2029-02-14', busAssigned: 'RAD 789 D', route: 'KL4', rating: 4.5, experience: 14, status: 'On Duty', joinDate: '2017-09-01' },
  { id: 'cap-5', name: 'Jeannette Mukamana', phone: '+250 788 555 005', license: 'RWA-DR-2018-0005', licenseExpiry: '2027-06-01', busAssigned: 'RAE 012 E', route: 'KL2', rating: 4.6, experience: 6, status: 'On Duty', joinDate: '2021-02-20' },
  { id: 'cap-6', name: 'Patrick Niyonzima', phone: '+250 788 666 006', license: 'RWA-DR-2019-0006', licenseExpiry: '2026-09-15', busAssigned: 'RAF 345 F', route: 'KL5', rating: 4.8, experience: 5, status: 'On Duty', joinDate: '2021-07-01' },
  { id: 'cap-7', name: 'Alice Mukandayisenga', phone: '+250 788 777 007', license: 'RWA-DR-2016-0007', licenseExpiry: '2028-01-20', busAssigned: 'RAG 678 G', route: 'KL6', rating: 4.7, experience: 10, status: 'On Duty', joinDate: '2019-05-15' },
  { id: 'cap-8', name: 'Claude Bizimana', phone: '+250 788 888 008', license: 'RWA-DR-2015-0008', licenseExpiry: '2025-12-01', busAssigned: '—', route: '—', rating: 4.3, experience: 8, status: 'On Leave', joinDate: '2020-11-01' },
  { id: 'cap-9', name: 'Francine Uwitonze', phone: '+250 788 999 009', license: 'RWA-DR-2020-0009', licenseExpiry: '2027-04-10', busAssigned: '—', route: '—', rating: 4.6, experience: 4, status: 'Off Duty', joinDate: '2022-01-10' },
]

const INITIAL_TERMINALS: Terminal[] = [
  { id: 'HT-01', name: 'Nyabugogo Main', location: 'Nyabugogo, Kigali', type: 'Fixed POS', status: 'Online', lastTx: '2024-05-12 19:10', totalToday: 480000, accepts: ['MoMo', 'Card', 'Cash'] },
  { id: 'HT-02', name: 'Musanze Bus Park', location: 'Musanze City', type: 'Fixed POS', status: 'Online', lastTx: '2024-05-12 18:55', totalToday: 320000, accepts: ['MoMo', 'Airtel'] },
  { id: 'HT-03', name: 'Rubavu Terminal', location: 'Rubavu (Gisenyi)', type: 'Mobile POS', status: 'Online', lastTx: '2024-05-12 17:30', totalToday: 290000, accepts: ['MoMo', 'Cash'] },
  { id: 'HT-04', name: 'Kigali Remera', location: 'Remera, Kigali', type: 'Fixed POS', status: 'Maintenance', lastTx: '2024-05-11 20:00', totalToday: 0, accepts: ['MoMo', 'Card', 'Cash'] },
  { id: 'HT-05', name: 'Huye Bus Terminal', location: 'Huye (Butare)', type: 'Mobile POS', status: 'Online', lastTx: '2024-05-12 19:05', totalToday: 175000, accepts: ['Airtel', 'MoMo'] },
  { id: 'HT-06', name: 'Rusizi Border', location: 'Rusizi (Cyangugu)', type: 'Fixed POS', status: 'Offline', lastTx: '2024-05-10 09:00', totalToday: 0, accepts: ['Cash'] },
]

const INITIAL_TRANSACTIONS: Transaction[] = [
  { id: 'tx-1', route: 'KL1', from: 'Kigali', to: 'Musanze', captain: 'Jean Paul Habimana', date: '2024-05-12 08:30', amount: 84000, method: 'MoMo', status: 'Success', passengers: 42 },
  { id: 'tx-2', route: 'KL2', from: 'Kigali', to: 'Huye', captain: 'Marie Claire Uwimana', date: '2024-05-12 09:15', amount: 96000, method: 'Cash', status: 'Success', passengers: 38 },
  { id: 'tx-3', route: 'KL3', from: 'Kigali', to: 'Rubavu', captain: 'Emmanuel Nsabimana', date: '2024-05-12 10:00', amount: 138000, method: 'Card', status: 'Success', passengers: 46 },
  { id: 'tx-4', route: 'KL4', from: 'Kigali', to: 'Rusizi', captain: 'Celestin Ndayisaba', date: '2024-05-12 11:30', amount: 115000, method: 'MoMo', status: 'Pending', passengers: 35 },
  { id: 'tx-5', route: 'KL1', from: 'Kigali', to: 'Musanze', captain: 'Jean Paul Habimana', date: '2024-05-12 12:00', amount: 90000, method: 'Cash', status: 'Success', passengers: 45 },
  { id: 'tx-6', route: 'KL2', from: 'Kigali', to: 'Huye', captain: 'Marie Claire Uwimana', date: '2024-05-12 13:45', amount: 20000, method: 'Airtel', status: 'Failed', passengers: 8 },
]

const INITIAL_AUDITS: AuditLog[] = [
  { id: 'aud-1', timestamp: '2024-05-12 19:15', user: 'Mugisha Eric', action: 'Login', module: 'System', detail: 'Mugisha Eric (admin) yinjiye mu sisiteme — Operations Manager' },
  { id: 'aud-2', timestamp: '2024-05-12 18:30', user: 'Keza Aline', action: 'Created', module: 'Ticket', detail: 'Ticket HZ-849201 booked for Nyabugogo -> Musanze' },
]

// Global in-memory storage on Cloudflare Edge instance
const db = {
  users: [...INITIAL_USERS],
  routes: [...INITIAL_ROUTES],
  buses: [...INITIAL_BUSES],
  captains: [...INITIAL_CAPTAINS],
  terminals: [...INITIAL_TERMINALS],
  transactions: [...INITIAL_TRANSACTIONS],
  audits: [...INITIAL_AUDITS],
  tickets: [
    {
      id: 'tkt-init-1',
      pnr: 'HZ-33F021',
      routeNumber: 'KL1',
      fromCity: 'Kigali',
      toCity: 'Musanze',
      departureDate: new Date().toISOString().slice(0, 10),
      departureTime: '09:30',
      arrivalTime: '11:45',
      busPlate: 'RAA 001 A',
      busModel: 'Yutong ZK6122',
      captainName: 'Jean Paul Habimana',
      seatNumbers: '14, 15',
      seatsCount: 2,
      passengerName: 'Alice Mutoni',
      passengerPhone: '+250 788 999 888',
      passengerGender: 'Female',
      boardingStop: 'Nyabugogo, Kigali',
      dropoffStop: 'Musanze Bus Park',
      unitPrice: 2000,
      totalAmount: 4000,
      paymentMethod: 'MoMo',
      bookingType: 'Purchase',
      status: 'Confirmed' as const,
      paidAt: new Date().toISOString(),
      qrCodeData: JSON.stringify({ pnr: 'HZ-33F021', passenger: 'Alice Mutoni', route: 'Kigali → Musanze (KL1)' }),
      createdAt: new Date().toISOString(),
    },
  ] as Ticket[],
}

// Helper: JSON response
function json(data: any, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  })
}

// Deterministic mock seats
function getDeterministicOccupiedSeats(tripSeed: string, capacity: number) {
  const map = new Map<number, { gender: 'Male' | 'Female'; status: 'sold' }>()
  let hash = 0
  for (let i = 0; i < tripSeed.length; i++) hash = (hash * 31 + tripSeed.charCodeAt(i)) >>> 0
  const count = Math.floor(capacity * 0.22) + (hash % 6)
  for (let i = 1; i <= count; i++) {
    const seatNum = ((hash + i * 7) % capacity) + 1
    if (!map.has(seatNum)) {
      map.set(seatNum, { gender: (hash + i) % 2 === 0 ? 'Male' : 'Female', status: 'sold' })
    }
  }
  return map
}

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

function addMinutes(timeStr: string, mins: number) {
  const [h, m] = timeStr.split(':').map(Number)
  const total = h * 60 + m + mins
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function formatDuration(mins: number) {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h ${m > 0 ? `${m}m` : ''}` : `${m}m`
}

export async function onRequest(context: { request: Request }) {
  const req = context.request
  const url = new URL(req.url)
  const path = url.pathname.replace(/^\/api/, '')

  // Handle CORS Preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    })
  }

  // Health check
  if (path === '/health') {
    return json({ ok: true, service: 'horizon-api-cloudflare-edge' })
  }

  // 1. AUTH
  if (path === '/auth/login' && req.method === 'POST') {
    const body = await req.json().catch(() => ({})) as any
    const email = String(body.email || '').toLowerCase()
    const password = String(body.password || '')

    const user = db.users.find(u => u.email.toLowerCase() === email && u.passwordHash === password)
    if (!user) {
      return json({ error: "Imeli cyangwa ijambo ry'ibanga si ryo." }, 401)
    }

    const token = btoa(JSON.stringify({ userId: user.id, role: user.role, time: Date.now() }))
    return json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        title: user.title,
        captainName: user.captainName,
      },
    })
  }

  if (path === '/auth/me') {
    const auth = req.headers.get('Authorization')
    if (!auth?.startsWith('Bearer ')) return json({ error: 'Authentication required.' }, 401)
    try {
      const payload = JSON.parse(atob(auth.slice(7)))
      const user = db.users.find(u => u.id === payload.userId)
      if (!user) return json({ error: 'User not found.' }, 401)
      return json({
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          title: user.title,
          captainName: user.captainName,
        },
      })
    } catch {
      return json({ error: 'Invalid token.' }, 401)
    }
  }

  if (path === '/auth/logout') {
    return json({ ok: true })
  }

  // 2. ROUTES
  if (path === '/routes' && req.method === 'GET') {
    return json(db.routes)
  }

  // 3. BUSES
  if (path === '/buses' && req.method === 'GET') {
    return json(db.buses)
  }

  // 4. CAPTAINS
  if (path === '/captains' && req.method === 'GET') {
    return json(db.captains)
  }

  // 5. TERMINALS
  if (path === '/terminals' && req.method === 'GET') {
    return json(db.terminals)
  }

  // 6. TRANSACTIONS
  if (path === '/transactions' && req.method === 'GET') {
    return json(db.transactions)
  }

  // 7. AUDIT LOGS
  if (path === '/audit-logs' && req.method === 'GET') {
    return json(db.audits)
  }

  // 8. DASHBOARD STATS
  if (path === '/dashboard/stats') {
    return json({
      activeRoutes: db.routes.filter(r => r.status === 'Active').length,
      totalRoutes: db.routes.length,
      activeBuses: db.buses.filter(b => b.status === 'Active' || b.status === 'In Service').length,
      totalBuses: db.buses.filter(b => b.status !== 'Retired').length,
      onDutyCaptains: db.captains.filter(c => c.status === 'On Duty').length,
      totalCaptains: db.captains.length,
    })
  }

  // 9. DASHBOARD REVENUE
  if (path.startsWith('/dashboard/revenue')) {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    return json({
      year: 2026,
      monthly: months.map((month, idx) => ({
        month,
        revenue: 450000 + ((idx * 83721) % 550000),
      })),
    })
  }

  // 10. OPERATIONS ACTIVE
  if (path === '/operations/active') {
    return json({
      buses: db.buses.filter(b => b.status === 'Active').map(b => ({
        id: b.id,
        plate: b.regNumber,
        route: b.route,
        from: b.route === 'KL1' ? 'Kigali' : 'Nyabugogo',
        to: b.route === 'KL1' ? 'Musanze' : 'Huye',
        driver: b.captain,
        status: b.status,
        currentStop: b.currentStop || 'Nyabugogo',
        trackingStatus: b.trackingStatus || 'OnRoute',
        latitude: b.latitude || -1.9441,
        longitude: b.longitude || 30.0619,
      })),
      stationWorkers: db.users.filter(u => u.role === 'agent').map(u => ({
        id: u.id,
        name: u.name,
        role: u.role,
        station: u.station || 'Nyabugogo, Kigali',
        title: u.title,
        dutyStatus: 'OnDuty',
      })),
      drivers: db.captains.filter(c => c.status === 'On Duty').map(c => ({
        id: c.id,
        name: c.name,
        route: c.route,
        bus: c.busAssigned,
        phone: c.phone,
        status: c.status,
      })),
      routes: db.routes.map(r => ({
        id: r.id,
        number: r.number,
        from: r.from,
        to: r.to,
        fare: r.fare,
        status: r.status,
        busesActive: r.busesAssigned,
        driversOnDuty: 1,
      })),
    })
  }

  // 11. TRACKING LIVE
  if (path === '/tracking/live') {
    return json(
      db.buses.filter(b => b.status === 'Active' || b.status === 'In Service').map(b => ({
        id: b.id,
        plate: b.regNumber,
        route: b.route,
        captain: b.captain,
        speed: 55 + Math.floor(Math.random() * 20),
        fuel: 75,
        lat: b.latitude || -1.9441,
        lng: b.longitude || 30.0619,
        passengers: 38,
        capacity: b.capacity,
        currentStop: b.currentStop || 'Nyabugogo',
        stopProgress: b.stopProgress || 50,
        trackingStatus: b.trackingStatus || 'OnRoute',
      }))
    )
  }

  // 12. OBILET TICKETING - TRIPS SEARCH
  if (path.startsWith('/tickets/trips') && !path.includes('/seats')) {
    const fromQuery = (url.searchParams.get('from') || '').toLowerCase().trim()
    const toQuery = (url.searchParams.get('to') || '').toLowerCase().trim()
    const dateQuery = url.searchParams.get('date') || new Date().toISOString().slice(0, 10)

    const trips: any[] = []

    for (const route of db.routes.filter(r => r.status === 'Active')) {
      const stops = ROUTE_STOPS[route.number] || []
      const durationMins = Math.max(45, Math.round((route.distance / 55) * 60))
      const assignedBus = db.buses.find(b => b.route === route.number) || db.buses[0]
      const assignedCaptain = db.captains.find(c => c.route === route.number) || db.captains[0]

      const directions = [
        { dir: 'OUT', from: route.from, to: route.to, stops },
        { dir: 'RET', from: route.to, to: route.from, stops: [...stops].reverse() },
      ]

      for (const d of directions) {
        if (fromQuery && !d.from.toLowerCase().includes(fromQuery) && !d.stops.some(s => s.name.toLowerCase().includes(fromQuery))) continue
        if (toQuery && !d.to.toLowerCase().includes(toQuery) && !d.stops.some(s => s.name.toLowerCase().includes(toQuery))) continue

        for (const schedule of DAILY_SCHEDULES) {
          const tripId = `${route.number}_${d.dir}_${dateQuery}_${schedule.time.replace(':', '')}`
          const deterministic = getDeterministicOccupiedSeats(tripId, assignedBus.capacity)

          const depTickets = db.tickets.filter(
            t => t.routeNumber === route.number && t.departureTime === schedule.time && t.fromCity === d.from
          )
          const booked = new Set<number>()
          for (const t of depTickets) {
            t.seatNumbers.split(',').forEach(s => booked.add(Number(s.trim())))
          }
          deterministic.forEach((_, k) => booked.add(k))

          trips.push({
            tripId,
            routeNumber: route.number,
            direction: d.dir,
            from: d.from,
            to: d.to,
            departureDate: dateQuery,
            departureTime: schedule.time,
            arrivalTime: addMinutes(schedule.time, durationMins),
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
              features: ['4G Free Wi-Fi', 'Climate AC Control', 'USB Charging Port', 'Reclining Seats 2+2', '20kg Luggage Allowance'],
            },
            captain: {
              name: assignedCaptain.name,
              rating: assignedCaptain.rating,
            },
            availableSeats: Math.max(0, assignedBus.capacity - booked.size),
            totalSeats: assignedBus.capacity,
            stops: d.stops,
          })
        }
      }
    }

    return json({ date: dateQuery, totalTrips: trips.length, trips })
  }

  // 13. OBILET SEAT MAP
  if (path.startsWith('/tickets/trips/') && path.endsWith('/seats')) {
    const rawTripId = path.replace('/tickets/trips/', '').replace('/seats', '')
    const tripId = decodeURIComponent(rawTripId)
    const parts = tripId.split('_')
    const routeNumber = parts[0] || 'KL1'
    const capacity = 48
    const deterministic = getDeterministicOccupiedSeats(tripId, capacity)

    const routeTickets = db.tickets.filter(t => t.routeNumber === routeNumber && t.status !== 'Cancelled')
    const seatsState: Record<number, any> = {}

    for (let i = 1; i <= capacity; i++) {
      seatsState[i] = { seatNumber: i, status: 'available' }
    }
    for (const [seatNum, info] of deterministic.entries()) {
      if (seatsState[seatNum]) seatsState[seatNum] = { seatNumber: seatNum, status: 'occupied', gender: info.gender }
    }
    for (const t of routeTickets) {
      t.seatNumbers.split(',').forEach(s => {
        const num = Number(s.trim())
        if (seatsState[num]) {
          seatsState[num] = {
            seatNumber: num,
            status: t.status === 'Reserved' ? 'reserved' : 'occupied',
            gender: t.passengerGender || 'Male',
            passengerName: t.passengerName,
            pnr: t.pnr,
          }
        }
      })
    }

    return json({
      tripId,
      routeNumber,
      capacity,
      fare: 2000,
      seats: Object.values(seatsState),
    })
  }

  // 14. OBILET BOOK TICKET
  if (path === '/tickets/book' && req.method === 'POST') {
    const body = await req.json().catch(() => ({})) as any
    const pnr = `HZ-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
    const seatsArray = Array.isArray(body.seatNumbers) ? body.seatNumbers.map(Number) : [14]
    const totalAmount = (body.unitPrice || 2000) * seatsArray.length

    const ticket: Ticket = {
      id: `tkt-${Date.now()}`,
      pnr,
      routeNumber: body.routeNumber || 'KL1',
      fromCity: body.fromCity || 'Kigali',
      toCity: body.toCity || 'Musanze',
      departureDate: body.departureDate || new Date().toISOString().slice(0, 10),
      departureTime: body.departureTime || '08:30',
      arrivalTime: body.arrivalTime || '10:45',
      busPlate: body.busPlate || 'RAA 001 A',
      busModel: body.busModel || 'Yutong Luxury Coach',
      captainName: body.captainName || 'Jean Paul Habimana',
      seatNumbers: seatsArray.join(', '),
      seatsCount: seatsArray.length,
      passengerName: body.passengerName || 'Passenger',
      passengerPhone: body.passengerPhone || '+250 788 000 000',
      passengerEmail: body.passengerEmail,
      passengerGender: body.passengerGender || 'Male',
      passengerIdNumber: body.passengerIdNumber,
      boardingStop: body.boardingStop || body.fromCity,
      dropoffStop: body.dropoffStop || body.toCity,
      unitPrice: body.unitPrice || 2000,
      totalAmount,
      paymentMethod: body.paymentMethod || 'MoMo',
      bookingType: body.bookingType || 'Purchase',
      status: body.bookingType === 'Reservation' ? 'Reserved' : 'Confirmed',
      reservedUntil: body.bookingType === 'Reservation' ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : undefined,
      paidAt: body.bookingType === 'Reservation' ? undefined : new Date().toISOString(),
      qrCodeData: JSON.stringify({ pnr, passenger: body.passengerName, route: `${body.fromCity} → ${body.toCity}` }),
      createdAt: new Date().toISOString(),
    }

    db.tickets.unshift(ticket)

    if (ticket.status === 'Confirmed') {
      db.transactions.unshift({
        id: `tx-${Date.now()}`,
        route: ticket.routeNumber,
        from: ticket.fromCity,
        to: ticket.toCity,
        captain: ticket.captainName,
        date: new Date().toISOString().slice(0, 16).replace('T', ' '),
        amount: ticket.totalAmount,
        method: ticket.paymentMethod,
        status: 'Success',
        passengers: ticket.seatsCount,
      })
    }

    db.audits.unshift({
      id: `aud-${Date.now()}`,
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      user: ticket.passengerName,
      action: 'Created',
      module: 'Ticket',
      detail: `Ticket ${pnr} issued for ${ticket.fromCity} -> ${ticket.toCity}`,
    })

    return json(ticket, 201)
  }

  // 15. OBILET LOOKUP
  if (path.startsWith('/tickets/lookup')) {
    const pnr = (url.searchParams.get('pnr') || '').toUpperCase().trim()
    const phone = (url.searchParams.get('phone') || '').trim()

    let results = db.tickets
    if (pnr) results = results.filter(t => t.pnr === pnr)
    else if (phone) results = results.filter(t => t.passengerPhone.includes(phone))

    return json(results)
  }

  // 16. OBILET TICKETS LIST
  if (path === '/tickets' && req.method === 'GET') {
    return json(db.tickets)
  }

  // 17. CONFIRM PAYMENT FOR RESERVED TICKET
  if (path.endsWith('/confirm-payment') && req.method === 'POST') {
    const id = path.split('/')[2]
    const ticket = db.tickets.find(t => t.id === id)
    if (!ticket) return json({ error: 'Ticket not found' }, 404)

    ticket.status = 'Confirmed'
    ticket.paidAt = new Date().toISOString()
    ticket.reservedUntil = undefined

    db.transactions.unshift({
      id: `tx-${Date.now()}`,
      route: ticket.routeNumber,
      from: ticket.fromCity,
      to: ticket.toCity,
      captain: ticket.captainName,
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      amount: ticket.totalAmount,
      method: ticket.paymentMethod,
      status: 'Success',
      passengers: ticket.seatsCount,
    })

    return json(ticket)
  }

  // 18. CANCEL TICKET
  if (path.endsWith('/cancel') && req.method === 'POST') {
    const id = path.split('/')[2]
    const ticket = db.tickets.find(t => t.id === id)
    if (!ticket) return json({ error: 'Ticket not found' }, 404)

    ticket.status = 'Cancelled'
    ticket.cancelledAt = new Date().toISOString()
    return json(ticket)
  }

  // 19. CHECKIN
  if (path.endsWith('/checkin') && req.method === 'POST') {
    const id = path.split('/')[2]
    const ticket = db.tickets.find(t => t.id === id)
    if (!ticket) return json({ error: 'Ticket not found' }, 404)

    ticket.status = 'CheckedIn'
    ticket.checkedInAt = new Date().toISOString()
    return json(ticket)
  }

  return json({ error: `Not found: ${path}` }, 404)
}
