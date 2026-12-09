// Horizon Express — Cloudflare Pages Edge API
// Backed by Supabase PostgreSQL for persistent storage.

import { createClient, type SupabaseClient } from '@supabase/supabase-js'

interface Env {
  SUPABASE_URL: string
  SUPABASE_SERVICE_KEY: string
  JWT_SECRET: string
}

// ── Crypto helpers (Web Crypto API — no Node.js needed) ──────────────────────

function b64url(input: ArrayBuffer | string): string {
  const str =
    typeof input === 'string'
      ? btoa(input)
      : btoa(String.fromCharCode(...new Uint8Array(input)))
  return str.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '')
}

function decodeB64url(str: string): string {
  return atob(str.replace(/-/g, '+').replace(/_/g, '/'))
}

async function signJWT(payload: object, secret: string): Promise<string> {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64url(JSON.stringify(payload))
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(`${header}.${body}`),
  )
  return `${header}.${body}.${b64url(sig)}`
}

async function verifyJWT(token: string, secret: string): Promise<Record<string, unknown>> {
  const parts = token.split('.')
  if (parts.length !== 3) throw new Error('Invalid token format')
  const [header, body, sig] = parts
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['verify'],
  )
  const sigBytes = Uint8Array.from(decodeB64url(sig), (c) => c.charCodeAt(0))
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    sigBytes,
    new TextEncoder().encode(`${header}.${body}`),
  )
  if (!valid) throw new Error('Invalid signature')
  return JSON.parse(decodeB64url(body))
}

async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const saltHex = Array.from(salt)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256,
  )
  const hashHex = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return `pbkdf2:${saltHex}:${hashHex}`
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (!stored.startsWith('pbkdf2:')) {
    return password === stored
  }
  const parts = stored.split(':')
  if (parts.length !== 3) return false
  const [, saltHex, storedHash] = parts
  const salt = new Uint8Array(
    saltHex.match(/.{2}/g)!.map((h) => parseInt(h, 16)),
  )
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256,
  )
  const computedHash = Array.from(new Uint8Array(bits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
  return computedHash === storedHash
}

// ── Row mappers (DB snake_case → frontend camelCase) ─────────────────────────

function mapRoute(r: any) {
  return {
    id: r.id,
    number: r.number,
    from: r.from_city,
    to: r.to_city,
    distance: r.distance,
    fare: r.fare,
    stops: r.stops,
    busesAssigned: r.buses_assigned ?? 0,
    status: r.status,
  }
}

function mapBus(b: any) {
  return {
    id: b.id,
    regNumber: b.reg_number,
    model: b.model,
    capacity: b.capacity,
    type: b.type,
    route: b.route || '—',
    captain: b.captain || '—',
    status: b.status,
    lastService: b.last_service,
    totalKm: b.total_km,
    latitude: b.latitude,
    longitude: b.longitude,
    currentStop: b.current_stop,
    trackingStatus: b.tracking_status,
    stopProgress: b.stop_progress,
  }
}

function mapCaptain(c: any) {
  return {
    id: c.id,
    name: c.name,
    phone: c.phone,
    license: c.license,
    licenseExpiry: c.license_expiry,
    busAssigned: c.bus_assigned || '—',
    route: c.route || '—',
    rating: c.rating,
    experience: c.experience,
    status: c.status,
    joinDate: c.join_date,
  }
}

function mapTerminal(t: any) {
  return {
    id: t.id,
    name: t.name,
    location: t.location,
    type: t.type,
    status: t.status,
    lastTx: t.last_tx,
    totalToday: t.total_today,
    accepts: t.accepts || [],
  }
}

function mapTransaction(t: any) {
  return {
    id: t.id,
    route: t.route,
    from: t.from_city,
    to: t.to_city,
    captain: t.captain,
    date: t.date,
    amount: t.amount,
    method: t.method,
    status: t.status,
    passengers: t.passengers,
  }
}

function mapAuditLog(a: any) {
  return {
    id: a.id,
    timestamp: a.timestamp,
    user: a.user_name,
    action: a.action,
    module: a.module,
    detail: a.detail,
  }
}

function mapTicket(t: any) {
  return {
    id: t.id,
    pnr: t.pnr,
    routeNumber: t.route_number,
    fromCity: t.from_city,
    toCity: t.to_city,
    departureDate: t.departure_date,
    departureTime: t.departure_time,
    arrivalTime: t.arrival_time,
    busPlate: t.bus_plate,
    busModel: t.bus_model,
    captainName: t.captain_name,
    seatNumbers: t.seat_numbers,
    seatsCount: t.seats_count,
    passengerName: t.passenger_name,
    passengerPhone: t.passenger_phone,
    passengerEmail: t.passenger_email,
    passengerGender: t.passenger_gender,
    passengerIdNumber: t.passenger_id_number,
    boardingStop: t.boarding_stop,
    dropoffStop: t.dropoff_stop,
    unitPrice: t.unit_price,
    totalAmount: t.total_amount,
    paymentMethod: t.payment_method,
    bookingType: t.booking_type,
    status: t.status,
    reservedUntil: t.reserved_until,
    paidAt: t.paid_at,
    checkedInAt: t.checked_in_at,
    cancelledAt: t.cancelled_at,
    qrCodeData: t.qr_code_data,
    createdAt: t.created_at,
  }
}

// ── Trip generation helpers (computed, not stored) ────────────────────────────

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

function addMinutes(timeStr: string, mins: number): string {
  const [h, m] = timeStr.split(':').map(Number)
  const total = h * 60 + m + mins
  return `${String(Math.floor(total / 60) % 24).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`
}

function formatDuration(mins: number): string {
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return h > 0 ? `${h}h${m > 0 ? ` ${m}m` : ''}` : `${m}m`
}

function getDeterministicOccupied(tripSeed: string, capacity: number): Set<number> {
  let hash = 0
  for (let i = 0; i < tripSeed.length; i++)
    hash = ((hash * 31 + tripSeed.charCodeAt(i)) >>> 0)
  const count = Math.floor(capacity * 0.22) + (hash % 6)
  const set = new Set<number>()
  for (let i = 1; i <= count; i++) {
    set.add(((hash + i * 7) % capacity) + 1)
  }
  return set
}

// ── CORS headers ──────────────────────────────────────────────────────────────

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  })
}

function err(message: string, status = 400): Response {
  return json({ error: message }, status)
}

// ── Main handler ──────────────────────────────────────────────────────────────

export async function onRequest(context: { request: Request; env: Env }) {
  const { request: req, env } = context

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS })
  }

  const supabase: SupabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, {
    global: { fetch: fetch.bind(globalThis) },
    auth: { persistSession: false },
  })

  const url = new URL(req.url)
  const path = url.pathname.replace(/^\/api/, '')
  const method = req.method

  async function getAuthUser(): Promise<{ id: string; name: string; role: string; email: string } | null> {
    const auth = req.headers.get('Authorization')
    if (!auth?.startsWith('Bearer ')) return null
    try {
      const payload = await verifyJWT(auth.slice(7), env.JWT_SECRET)
      return payload as { id: string; name: string; role: string; email: string }
    } catch {
      return null
    }
  }

  async function writeAudit(userName: string, action: string, module: string, detail: string) {
    await supabase.from('audit_logs').insert({
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      user_name: userName,
      action,
      module,
      detail,
    })
  }

  // ── Health ────────────────────────────────────────────────────────────────
  if (path === '/health') {
    return json({ ok: true, service: 'horizon-api', db: 'supabase' })
  }

  // ── AUTH ──────────────────────────────────────────────────────────────────
  if (path === '/auth/login' && method === 'POST') {
    const body = await req.json().catch(() => ({})) as any
    const email = String(body.email || '').toLowerCase().trim()
    const password = String(body.password || '')

    const { data: user, error } = await supabase
      .from('users')
      .select('id,name,email,password_hash,role,title,station,captain_name')
      .eq('email', email)
      .single()

    if (error || !user) return err("Invalid email or password.", 401)

    const ok = await verifyPassword(password, user.password_hash)
    if (!ok) return err("Invalid email or password.", 401)

    const token = await signJWT(
      { userId: user.id, name: user.name, role: user.role, email: user.email, exp: Math.floor(Date.now() / 1000) + 86400 * 7 },
      env.JWT_SECRET,
    )

    await supabase.from('audit_logs').insert({
      timestamp: new Date().toISOString().slice(0, 16).replace('T', ' '),
      user_name: user.name,
      action: 'Login',
      module: 'System',
      detail: `${user.name} (${user.role}) signed in`,
    })

    return json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        title: user.title,
        station: user.station,
        captainName: user.captain_name,
      },
    })
  }

  if (path === '/auth/me' && method === 'GET') {
    const authUser = await getAuthUser()
    if (!authUser) return err('Authentication required.', 401)

    const { data: user } = await supabase
      .from('users')
      .select('id,name,email,role,title,station,captain_name')
      .eq('id', authUser.id)
      .single()

    if (!user) return err('User not found.', 401)
    return json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        title: user.title,
        station: user.station,
        captainName: user.captain_name,
      },
    })
  }

  if (path === '/auth/logout' && method === 'POST') {
    return json({ ok: true })
  }

  // ── ROUTES ────────────────────────────────────────────────────────────────
  if (path === '/routes') {
    if (method === 'GET') {
      const { data } = await supabase.from('routes').select('*').order('number')
      return json((data || []).map(mapRoute))
    }
    if (method === 'POST') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const body = await req.json().catch(() => ({})) as any
      const { data, error } = await supabase
        .from('routes')
        .insert({
          number: body.number,
          from_city: body.from,
          to_city: body.to,
          distance: Number(body.distance),
          fare: Number(body.fare),
          stops: Number(body.stops),
          buses_assigned: 0,
          status: body.status || 'Active',
        })
        .select()
        .single()
      if (error) return err(error.message)
      await writeAudit(authUser.name, 'Created', 'Route', `Route ${body.number} — ${body.from} → ${body.to} added`)
      return json(mapRoute(data), 201)
    }
  }

  const routeById = path.match(/^\/routes\/([^/]+)$/)
  if (routeById) {
    const id = routeById[1]
    if (method === 'PUT') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const body = await req.json().catch(() => ({})) as any
      const { data, error } = await supabase
        .from('routes')
        .update({
          number: body.number,
          from_city: body.from,
          to_city: body.to,
          distance: Number(body.distance),
          fare: Number(body.fare),
          stops: Number(body.stops),
          status: body.status,
        })
        .eq('id', id)
        .select()
        .single()
      if (error) return err(error.message)
      await writeAudit(authUser.name, 'Updated', 'Route', `Route ${body.number} (${body.from} → ${body.to}) updated`)
      return json(mapRoute(data))
    }
    if (method === 'DELETE') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const { data: existing } = await supabase.from('routes').select('number,from_city,to_city').eq('id', id).single()
      await supabase.from('routes').delete().eq('id', id)
      if (existing) {
        await writeAudit(authUser.name, 'Deleted', 'Route', `Route ${existing.number} (${existing.from_city} → ${existing.to_city}) removed`)
      }
      return json({ ok: true })
    }
  }

  // ── BUSES ─────────────────────────────────────────────────────────────────
  if (path === '/buses') {
    if (method === 'GET') {
      const { data } = await supabase.from('buses').select('*').order('reg_number')
      return json((data || []).map(mapBus))
    }
    if (method === 'POST') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const body = await req.json().catch(() => ({})) as any
      const newRoute = body.route && body.route !== '—' ? body.route : null
      const newCaptain = body.captain && body.captain !== '—' ? body.captain : null

      const { data, error } = await supabase
        .from('buses')
        .insert({
          reg_number: body.regNumber,
          model: body.model,
          capacity: Number(body.capacity),
          type: body.type,
          route: newRoute,
          captain: newCaptain,
          status: body.status || 'Active',
          last_service: body.lastService,
          total_km: Number(body.totalKm) || 0,
        })
        .select()
        .single()
      if (error) return err(error.message)

      if (newRoute) {
        const { data: rd } = await supabase.from('routes').select('id,buses_assigned').eq('number', newRoute).single()
        if (rd) await supabase.from('routes').update({ buses_assigned: rd.buses_assigned + 1 }).eq('id', rd.id)
      }
      if (newCaptain) {
        await supabase.from('captains').update({ bus_assigned: body.regNumber }).eq('name', newCaptain)
      }
      await writeAudit(authUser.name, 'Created', 'Bus', `Bus ${body.regNumber} — ${body.model} added to fleet`)
      return json(mapBus(data), 201)
    }
  }

  const busById = path.match(/^\/buses\/([^/]+)$/)
  if (busById) {
    const id = busById[1]
    if (method === 'PUT') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const body = await req.json().catch(() => ({})) as any
      const newRoute = body.route && body.route !== '—' ? body.route : null
      const newCaptain = body.captain && body.captain !== '—' ? body.captain : null

      const { data: existing } = await supabase.from('buses').select('route,captain,reg_number').eq('id', id).single()
      const oldRoute = existing?.route || null
      const oldCaptain = existing?.captain || null

      const { data, error } = await supabase
        .from('buses')
        .update({
          reg_number: body.regNumber,
          model: body.model,
          capacity: Number(body.capacity),
          type: body.type,
          route: newRoute,
          captain: newCaptain,
          status: body.status,
          last_service: body.lastService,
          total_km: Number(body.totalKm) || 0,
        })
        .eq('id', id)
        .select()
        .single()
      if (error) return err(error.message)

      if (oldRoute !== newRoute) {
        if (oldRoute) {
          const { data: rd } = await supabase.from('routes').select('id,buses_assigned').eq('number', oldRoute).single()
          if (rd) await supabase.from('routes').update({ buses_assigned: Math.max(0, rd.buses_assigned - 1) }).eq('id', rd.id)
        }
        if (newRoute) {
          const { data: rd } = await supabase.from('routes').select('id,buses_assigned').eq('number', newRoute).single()
          if (rd) await supabase.from('routes').update({ buses_assigned: rd.buses_assigned + 1 }).eq('id', rd.id)
        }
      }
      if (oldCaptain !== newCaptain) {
        if (oldCaptain) await supabase.from('captains').update({ bus_assigned: '—' }).eq('name', oldCaptain)
        if (newCaptain) await supabase.from('captains').update({ bus_assigned: body.regNumber }).eq('name', newCaptain)
      }
      await writeAudit(authUser.name, 'Updated', 'Bus', `Bus ${body.regNumber} updated`)
      return json(mapBus(data))
    }
    if (method === 'DELETE') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const { data: existing } = await supabase.from('buses').select('route,captain,reg_number').eq('id', id).single()
      await supabase.from('buses').delete().eq('id', id)

      if (existing?.route) {
        const { data: rd } = await supabase.from('routes').select('id,buses_assigned').eq('number', existing.route).single()
        if (rd) await supabase.from('routes').update({ buses_assigned: Math.max(0, rd.buses_assigned - 1) }).eq('id', rd.id)
      }
      if (existing?.captain) {
        await supabase.from('captains').update({ bus_assigned: '—' }).eq('name', existing.captain)
      }
      await writeAudit(authUser.name, 'Deleted', 'Bus', `Bus ${existing?.reg_number} removed from fleet`)
      return json({ ok: true })
    }
  }

  // ── CAPTAINS ──────────────────────────────────────────────────────────────
  if (path === '/captains') {
    if (method === 'GET') {
      const { data } = await supabase.from('captains').select('*').order('name')
      return json((data || []).map(mapCaptain))
    }
    if (method === 'POST') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const body = await req.json().catch(() => ({})) as any
      const { data, error } = await supabase
        .from('captains')
        .insert({
          name: body.name,
          phone: body.phone,
          license: body.license,
          license_expiry: body.licenseExpiry,
          bus_assigned: '—',
          route: body.route || '—',
          rating: Number(body.rating) || 5.0,
          experience: Number(body.experience) || 0,
          status: body.status || 'Off Duty',
          join_date: body.joinDate,
        })
        .select()
        .single()
      if (error) return err(error.message)
      await writeAudit(authUser.name, 'Created', 'Captain', `Captain ${body.name} added`)
      return json(mapCaptain(data), 201)
    }
  }

  const captainById = path.match(/^\/captains\/([^/]+)$/)
  if (captainById) {
    const id = captainById[1]
    if (method === 'PUT') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const body = await req.json().catch(() => ({})) as any
      const { data: existing } = await supabase.from('captains').select('bus_assigned').eq('id', id).single()
      const { data, error } = await supabase
        .from('captains')
        .update({
          name: body.name,
          phone: body.phone,
          license: body.license,
          license_expiry: body.licenseExpiry,
          bus_assigned: existing?.bus_assigned || '—',
          route: body.route || '—',
          rating: Number(body.rating),
          experience: Number(body.experience),
          status: body.status,
          join_date: body.joinDate,
        })
        .eq('id', id)
        .select()
        .single()
      if (error) return err(error.message)
      await writeAudit(authUser.name, 'Updated', 'Captain', `Captain ${body.name} updated`)
      return json(mapCaptain(data))
    }
    if (method === 'DELETE') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const { data: existing } = await supabase.from('captains').select('name,bus_assigned').eq('id', id).single()
      if (existing?.bus_assigned && existing.bus_assigned !== '—') {
        await supabase.from('buses').update({ captain: null }).eq('reg_number', existing.bus_assigned)
      }
      await supabase.from('captains').delete().eq('id', id)
      if (existing) {
        await writeAudit(authUser.name, 'Deleted', 'Captain', `Captain ${existing.name} removed`)
      }
      return json({ ok: true })
    }
  }

  // ── TERMINALS ─────────────────────────────────────────────────────────────
  if (path === '/terminals') {
    if (method === 'GET') {
      const { data } = await supabase.from('terminals').select('*').order('name')
      return json((data || []).map(mapTerminal))
    }
    if (method === 'POST') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const body = await req.json().catch(() => ({})) as any
      const { data, error } = await supabase
        .from('terminals')
        .insert({
          id: body.id || `HT-${Date.now()}`,
          name: body.name,
          location: body.location,
          type: body.type,
          status: body.status || 'Offline',
          last_tx: body.lastTx || null,
          total_today: Number(body.totalToday) || 0,
          accepts: body.accepts || [],
        })
        .select()
        .single()
      if (error) return err(error.message)
      await writeAudit(authUser.name, 'Created', 'Terminal', `Terminal ${body.name} added`)
      return json(mapTerminal(data), 201)
    }
  }

  const terminalById = path.match(/^\/terminals\/([^/]+)$/)
  if (terminalById) {
    const id = terminalById[1]
    if (method === 'PUT') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const body = await req.json().catch(() => ({})) as any
      const { data, error } = await supabase
        .from('terminals')
        .update({
          name: body.name,
          location: body.location,
          type: body.type,
          status: body.status,
          last_tx: body.lastTx || null,
          total_today: Number(body.totalToday) || 0,
          accepts: body.accepts || [],
        })
        .eq('id', id)
        .select()
        .single()
      if (error) return err(error.message)
      await writeAudit(authUser.name, 'Updated', 'Terminal', `Terminal ${body.name} updated`)
      return json(mapTerminal(data))
    }
    if (method === 'DELETE') {
      const authUser = await getAuthUser()
      if (!authUser) return err('Authentication required.', 401)
      const { data: existing } = await supabase.from('terminals').select('name').eq('id', id).single()
      await supabase.from('terminals').delete().eq('id', id)
      if (existing) {
        await writeAudit(authUser.name, 'Deleted', 'Terminal', `Terminal ${existing.name} removed`)
      }
      return json({ ok: true })
    }
  }

  // ── TRANSACTIONS ──────────────────────────────────────────────────────────
  if (path === '/transactions') {
    if (method === 'GET') {
      const { data } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200)
      return json((data || []).map(mapTransaction))
    }
    if (method === 'POST') {
      const body = await req.json().catch(() => ({})) as any
      const { data, error } = await supabase
        .from('transactions')
        .insert({
          route: body.route,
          from_city: body.from,
          to_city: body.to,
          captain: body.captain,
          date: body.date,
          amount: Number(body.amount),
          method: body.method,
          status: body.status,
          passengers: Number(body.passengers),
        })
        .select()
        .single()
      if (error) return err(error.message)
      return json(mapTransaction(data), 201)
    }
  }

  // ── AUDIT LOGS ────────────────────────────────────────────────────────────
  if (path === '/audit-logs' && method === 'GET') {
    const { data } = await supabase
      .from('audit_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(200)
    return json((data || []).map(mapAuditLog))
  }

  // ── DASHBOARD ─────────────────────────────────────────────────────────────
  if (path === '/dashboard/stats' && method === 'GET') {
    const [{ count: totalRoutes }, { count: activeRoutes }, { count: totalBuses }, { count: activeBuses }, { count: totalCaptains }, { count: onDutyCaptains }] = await Promise.all([
      supabase.from('routes').select('*', { count: 'exact', head: true }),
      supabase.from('routes').select('*', { count: 'exact', head: true }).eq('status', 'Active'),
      supabase.from('buses').select('*', { count: 'exact', head: true }).neq('status', 'Retired'),
      supabase.from('buses').select('*', { count: 'exact', head: true }).in('status', ['Active', 'In Service']),
      supabase.from('captains').select('*', { count: 'exact', head: true }),
      supabase.from('captains').select('*', { count: 'exact', head: true }).eq('status', 'On Duty'),
    ])
    return json({ totalRoutes, activeRoutes, totalBuses, activeBuses, totalCaptains, onDutyCaptains })
  }

  if (path.startsWith('/dashboard/revenue') && method === 'GET') {
    const year = new Date().getFullYear()
    const { data: txRows } = await supabase
      .from('transactions')
      .select('date,amount')
      .eq('status', 'Success')
    const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
    const monthly = months.map((month, idx) => {
      const monthStr = String(idx + 1).padStart(2, '0')
      const total = (txRows || [])
        .filter(t => t.date && String(t.date).startsWith(`${year}-${monthStr}`))
        .reduce((sum, t) => sum + (Number(t.amount) || 0), 0)
      return { month, revenue: total }
    })
    return json({ year, monthly })
  }

  // ── OPERATIONS ────────────────────────────────────────────────────────────
  if (path === '/operations/active' && method === 'GET') {
    const [{ data: busRows }, { data: userRows }, { data: captainRows }, { data: routeRows }] = await Promise.all([
      supabase.from('buses').select('*').in('status', ['Active', 'In Service']),
      supabase.from('users').select('id,name,role,title,station').eq('role', 'agent'),
      supabase.from('captains').select('*').eq('status', 'On Duty'),
      supabase.from('routes').select('*').eq('status', 'Active'),
    ])

    const routeMap = new Map((routeRows || []).map(r => [r.number, r]))
    return json({
      buses: (busRows || []).map((b) => {
        const rInfo = b.route ? routeMap.get(b.route) : null
        return {
          id: b.id,
          plate: b.reg_number,
          route: b.route || '—',
          from: rInfo?.from_city || b.route || '—',
          to: rInfo?.to_city || '—',
          driver: b.captain || '—',
          status: b.status,
          currentStop: b.current_stop || rInfo?.from_city || 'Nyabugogo',
          regNumber: b.reg_number,
          trackingStatus: b.tracking_status || 'OnRoute',
          latitude: b.latitude || -1.9441,
          longitude: b.longitude || 30.0619,
        }
      }),
      stationWorkers: (userRows || []).map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        station: u.station || 'Nyabugogo, Kigali',
        title: u.title,
        dutyStatus: 'OnDuty',
      })),
      drivers: (captainRows || []).map((c) => ({
        id: c.id,
        name: c.name,
        route: c.route || '—',
        bus: c.bus_assigned || '—',
        phone: c.phone,
        status: c.status,
      })),
      routes: (routeRows || []).map((r) => ({
        id: r.id,
        number: r.number,
        from: r.from_city,
        to: r.to_city,
        fare: r.fare,
        status: r.status,
        busesActive: r.buses_assigned || 0,
        driversOnDuty: 1,
      })),
    })
  }

  // ── TRACKING ──────────────────────────────────────────────────────────────
  if (path === '/tracking/live' && method === 'GET') {
    const { data } = await supabase
      .from('buses')
      .select('*')
      .in('status', ['Active', 'In Service'])
    return json(
      (data || []).map((b) => ({
        id: b.id,
        plate: b.reg_number,
        route: b.route || '—',
        captain: b.captain || '—',
        speed: 55 + ((b.stop_progress || 0) % 20),
        fuel: 75,
        lat: b.latitude || -1.9441,
        lng: b.longitude || 30.0619,
        passengers: 38,
        capacity: b.capacity,
        currentStop: b.current_stop || 'Nyabugogo',
        stopProgress: b.stop_progress || 0,
        trackingStatus: b.tracking_status || 'OnRoute',
      })),
    )
  }

  const trackingRouteStops = path.match(/^\/tracking\/routes\/([^/]+)\/stops$/)
  if (trackingRouteStops && method === 'GET') {
    const routeNumber = decodeURIComponent(trackingRouteStops[1])
    const { data: routeData } = await supabase
      .from('routes')
      .select('number,from_city,to_city,status')
      .eq('number', routeNumber)
      .single()

    const { data: stops } = await supabase
      .from('route_stops')
      .select('name,latitude,longitude,stop_order')
      .eq('route_number', routeNumber)
      .order('stop_order')

    if (!routeData) return err('Route not found', 404)
    return json({
      route: routeNumber,
      from: routeData.from_city,
      to: routeData.to_city,
      status: routeData.status,
      stops: (stops || []).map((s) => ({
        name: s.name,
        latitude: s.latitude,
        longitude: s.longitude,
        order: s.stop_order,
      })),
    })
  }

  // ── TICKETING ─────────────────────────────────────────────────────────────

  // GET /tickets/trips — trip search
  if (path.startsWith('/tickets/trips') && !path.includes('/seats') && method === 'GET') {
    const fromQuery = (url.searchParams.get('from') || '').toLowerCase().trim()
    const toQuery   = (url.searchParams.get('to')   || '').toLowerCase().trim()
    const dateQuery = url.searchParams.get('date')  || new Date().toISOString().slice(0, 10)

    const { data: routeRows } = await supabase.from('routes').select('*').eq('status', 'Active')
    const { data: busRows }   = await supabase.from('buses').select('*')
    const { data: capRows }   = await supabase.from('captains').select('*')
    const { data: stopRows }  = await supabase.from('route_stops').select('*').order('stop_order')
    const { data: ticketRows }= await supabase.from('tickets').select('route_number,departure_time,from_city,seat_numbers,status')

    const stopsByRoute: Record<string, { name: string; latitude: number; longitude: number; order: number }[]> = {}
    for (const s of (stopRows || [])) {
      if (!stopsByRoute[s.route_number]) stopsByRoute[s.route_number] = []
      stopsByRoute[s.route_number].push({ name: s.name, latitude: s.latitude, longitude: s.longitude, order: s.stop_order })
    }

    const trips: unknown[] = []

    for (const route of (routeRows || [])) {
      const stops = stopsByRoute[route.number] || []
      const durationMins = Math.max(45, Math.round((route.distance / 55) * 60))
      const assignedBus = (busRows || []).find((b) => b.route === route.number) || (busRows || [])[0]
      const assignedCap = (capRows  || []).find((c) => c.route === route.number) || (capRows || [])[0]

      if (!assignedBus || !assignedCap) continue

      const directions = [
        { dir: 'OUT', from: route.from_city, to: route.to_city, stops },
        { dir: 'RET', from: route.to_city, to: route.from_city, stops: [...stops].reverse() },
      ]

      for (const d of directions) {
        const fMatch = !fromQuery || d.from.toLowerCase().includes(fromQuery) || d.stops.some((s) => s.name.toLowerCase().includes(fromQuery))
        const tMatch = !toQuery   || d.to.toLowerCase().includes(toQuery)     || d.stops.some((s) => s.name.toLowerCase().includes(toQuery))
        if (!fMatch || !tMatch) continue

        for (const sch of DAILY_SCHEDULES) {
          const tripId = `${route.number}_${d.dir}_${dateQuery}_${sch.time.replace(':', '')}`
          const deterministicSeats = getDeterministicOccupied(tripId, assignedBus.capacity)

          const booked = new Set<number>(deterministicSeats)
          for (const t of (ticketRows || [])) {
            if (t.route_number === route.number && t.departure_time === sch.time && t.from_city === d.from && t.status !== 'Cancelled') {
              t.seat_numbers.split(',').forEach((s: string) => booked.add(Number(s.trim())))
            }
          }

          trips.push({
            tripId,
            routeNumber: route.number,
            direction: d.dir,
            from: d.from,
            to: d.to,
            departureDate: dateQuery,
            departureTime: sch.time,
            arrivalTime: addMinutes(sch.time, durationMins),
            duration: formatDuration(durationMins),
            durationMinutes: durationMins,
            distanceKm: route.distance,
            fare: route.fare,
            scheduleName: sch.name,
            shift: sch.shift,
            operator: 'HORIZON EXPRESS',
            bus: {
              regNumber: assignedBus.reg_number,
              model: assignedBus.model,
              capacity: assignedBus.capacity,
              type: assignedBus.type,
            },
            captain: {
              name: assignedCap.name,
              rating: assignedCap.rating,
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

  // GET /tickets/trips/:tripId/seats — seat map
  const tripSeats = path.match(/^\/tickets\/trips\/([^/]+)\/seats$/)
  if (tripSeats && method === 'GET') {
    const tripId = decodeURIComponent(tripSeats[1])
    const routeNumber = tripId.split('_')[0] || 'KL1'

    const { data: busRow } = await supabase.from('buses').select('capacity,reg_number').eq('route', routeNumber).single()
    const capacity = busRow?.capacity || 48
    const fare = 2000

    const { data: ticketRows } = await supabase
      .from('tickets')
      .select('seat_numbers,status,passenger_name,passenger_gender,pnr')
      .eq('route_number', routeNumber)
      .neq('status', 'Cancelled')

    const deterministic = getDeterministicOccupied(tripId, capacity)
    const seats: Record<number, unknown> = {}

    for (let i = 1; i <= capacity; i++) {
      seats[i] = { seatNumber: i, status: 'available' }
    }
    for (const sn of deterministic) {
      if (seats[sn]) seats[sn] = { seatNumber: sn, status: 'occupied', gender: sn % 2 === 0 ? 'Female' : 'Male' }
    }
    for (const t of (ticketRows || [])) {
      t.seat_numbers.split(',').forEach((s: string) => {
        const num = Number(s.trim())
        if (seats[num]) {
          seats[num] = {
            seatNumber: num,
            status: t.status === 'Reserved' ? 'reserved' : 'occupied',
            gender: t.passenger_gender || 'Male',
            passengerName: t.passenger_name,
            pnr: t.pnr,
          }
        }
      })
    }

    return json({ tripId, routeNumber, capacity, fare, seats: Object.values(seats) })
  }

  // POST /tickets/book
  if (path === '/tickets/book' && method === 'POST') {
    const body = await req.json().catch(() => ({})) as any
    const pnr = `HZ-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
    const seatsArray: number[] = Array.isArray(body.seatNumbers)
      ? body.seatNumbers.map(Number)
      : [14]
    const totalAmount = (body.unitPrice || 2000) * seatsArray.length
    const isReservation = body.bookingType === 'Reservation'
    const now = new Date()

    const { data: ticketRow, error: ticketErr } = await supabase
      .from('tickets')
      .insert({
        pnr,
        route_number: body.routeNumber || 'KL1',
        from_city: body.fromCity || 'Kigali',
        to_city: body.toCity || 'Musanze',
        departure_date: body.departureDate || now.toISOString().slice(0, 10),
        departure_time: body.departureTime || '08:30',
        arrival_time: body.arrivalTime,
        bus_plate: body.busPlate || 'RAA 001 A',
        bus_model: body.busModel,
        captain_name: body.captainName,
        seat_numbers: seatsArray.join(', '),
        seats_count: seatsArray.length,
        passenger_name: body.passengerName || 'Passenger',
        passenger_phone: body.passengerPhone || '+250 788 000 000',
        passenger_email: body.passengerEmail || null,
        passenger_gender: body.passengerGender || 'Male',
        passenger_id_number: body.passengerIdNumber || null,
        boarding_stop: body.boardingStop || body.fromCity,
        dropoff_stop: body.dropoffStop || body.toCity,
        unit_price: body.unitPrice || 2000,
        total_amount: totalAmount,
        payment_method: body.paymentMethod || 'MoMo',
        booking_type: body.bookingType || 'Purchase',
        status: isReservation ? 'Reserved' : 'Confirmed',
        reserved_until: isReservation
          ? new Date(now.getTime() + 30 * 60 * 1000).toISOString()
          : null,
        paid_at: isReservation ? null : now.toISOString(),
        qr_code_data: JSON.stringify({ pnr, passenger: body.passengerName, route: `${body.fromCity} → ${body.toCity}` }),
      })
      .select()
      .single()

    if (ticketErr) return err(ticketErr.message)

    if (!isReservation) {
      await supabase.from('transactions').insert({
        route: body.routeNumber || 'KL1',
        from_city: body.fromCity,
        to_city: body.toCity,
        captain: body.captainName || '—',
        date: now.toISOString().slice(0, 16).replace('T', ' '),
        amount: totalAmount,
        method: body.paymentMethod || 'MoMo',
        status: 'Success',
        passengers: seatsArray.length,
      })
    }

    await supabase.from('audit_logs').insert({
      timestamp: now.toISOString().slice(0, 16).replace('T', ' '),
      user_name: body.passengerName || 'Guest',
      action: 'Created',
      module: 'Ticket',
      detail: `Ticket ${pnr} issued: ${body.fromCity} → ${body.toCity}`,
    })

    return json(mapTicket(ticketRow), 201)
  }

  // GET /tickets/lookup
  if (path.startsWith('/tickets/lookup') && method === 'GET') {
    const pnr   = (url.searchParams.get('pnr')   || '').toUpperCase().trim()
    const phone = (url.searchParams.get('phone') || '').trim()

    let query = supabase.from('tickets').select('*').order('created_at', { ascending: false })
    if (pnr)   query = query.eq('pnr', pnr)
    else if (phone) query = query.ilike('passenger_phone', `%${phone}%`)

    const { data } = await query.limit(20)
    return json((data || []).map(mapTicket))
  }

  // GET /tickets
  if (path === '/tickets' && method === 'GET') {
    let query = supabase.from('tickets').select('*').order('created_at', { ascending: false })
    const status = url.searchParams.get('status')
    const search = url.searchParams.get('search')
    const date   = url.searchParams.get('date')

    if (status) query = query.eq('status', status)
    if (date)   query = query.eq('departure_date', date)
    if (search) query = query.or(`pnr.ilike.%${search}%,passenger_name.ilike.%${search}%,passenger_phone.ilike.%${search}%`)

    const { data } = await query.limit(100)
    return json((data || []).map(mapTicket))
  }

  // POST /tickets/:id/confirm-payment
  const ticketConfirm = path.match(/^\/tickets\/([^/]+)\/confirm-payment$/)
  if (ticketConfirm && method === 'POST') {
    const id = ticketConfirm[1]
    const body = await req.json().catch(() => ({})) as any
    const now = new Date()

    const { data: ticket, error } = await supabase
      .from('tickets')
      .update({ status: 'Confirmed', paid_at: now.toISOString(), reserved_until: null })
      .eq('id', id)
      .select()
      .single()
    if (error) return err(error.message)

    await supabase.from('transactions').insert({
      route: ticket.route_number,
      from_city: ticket.from_city,
      to_city: ticket.to_city,
      captain: ticket.captain_name || '—',
      date: now.toISOString().slice(0, 16).replace('T', ' '),
      amount: ticket.total_amount,
      method: body.paymentMethod || ticket.payment_method,
      status: 'Success',
      passengers: ticket.seats_count,
    })

    return json(mapTicket(ticket))
  }

  // POST /tickets/:id/cancel
  const ticketCancel = path.match(/^\/tickets\/([^/]+)\/cancel$/)
  if (ticketCancel && method === 'POST') {
    const id = ticketCancel[1]
    const { data: ticket, error } = await supabase
      .from('tickets')
      .update({ status: 'Cancelled', cancelled_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) return err(error.message)
    return json(mapTicket(ticket))
  }

  // POST /tickets/:id/checkin
  const ticketCheckin = path.match(/^\/tickets\/([^/]+)\/checkin$/)
  if (ticketCheckin && method === 'POST') {
    const id = ticketCheckin[1]
    const { data: ticket, error } = await supabase
      .from('tickets')
      .update({ status: 'CheckedIn', checked_in_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single()
    if (error) return err(error.message)
    return json(mapTicket(ticket))
  }

  // ── ATTENDANCE ────────────────────────────────────────────────────────────

  if (path === '/attendance' && method === 'GET') {
    const authUser = await getAuthUser(request, env)
    if (!authUser) return err('Unauthorized', 401)
    const date = url.searchParams.get('date') ?? new Date().toISOString().slice(0, 10)
    const { data } = await supabase.from('attendance').select('*').eq('date', date).order('created_at', { ascending: true })
    return json((data || []).map((a: Record<string, unknown>) => ({
      id: a.id, captainName: a.captain_name, date: a.date,
      checkInTime: a.check_in_time, status: a.status, busAssigned: a.bus_assigned,
    })))
  }

  if (path === '/attendance' && method === 'POST') {
    const authUser = await getAuthUser(request, env)
    if (!authUser) return err('Unauthorized', 401)
    if (authUser.role !== 'admin') return err('Forbidden', 403)
    const body: Record<string, string> = await request.json()
    const { captainName, date, checkInTime, status, busAssigned } = body
    if (!captainName || !date || !checkInTime) return err('captainName, date, and checkInTime are required.')

    const { data: existing } = await supabase.from('attendance').select('id').eq('captain_name', captainName).eq('date', date).single()
    if (existing) return err('Attendance already recorded for this driver today.', 409)

    const { data, error } = await supabase.from('attendance').insert({
      captain_name: captainName, date, check_in_time: checkInTime,
      status: status ?? 'Present', bus_assigned: busAssigned ?? '—',
    }).select().single()
    if (error) return err(error.message)
    await writeAudit(authUser.name, 'Created', 'Captain', `Attendance recorded for ${captainName} on ${date}`)
    return json({ id: data.id, captainName: data.captain_name, date: data.date, checkInTime: data.check_in_time, status: data.status, busAssigned: data.bus_assigned }, 201)
  }

  const attendanceId = path.match(/^\/attendance\/([^/]+)$/)

  if (attendanceId && method === 'PUT') {
    const authUser = await getAuthUser(request, env)
    if (!authUser) return err('Unauthorized', 401)
    if (authUser.role !== 'admin') return err('Forbidden', 403)
    const id = attendanceId[1]
    const body: Record<string, string> = await request.json()
    const updates: Record<string, string> = {}
    if (body.checkInTime !== undefined) updates.check_in_time = body.checkInTime
    if (body.status      !== undefined) updates.status        = body.status
    if (body.busAssigned !== undefined) updates.bus_assigned  = body.busAssigned
    const { data, error } = await supabase.from('attendance').update(updates).eq('id', id).select().single()
    if (error) return err(error.message)
    return json({ id: data.id, captainName: data.captain_name, date: data.date, checkInTime: data.check_in_time, status: data.status, busAssigned: data.bus_assigned })
  }

  if (attendanceId && method === 'DELETE') {
    const authUser = await getAuthUser(request, env)
    if (!authUser) return err('Unauthorized', 401)
    if (authUser.role !== 'admin') return err('Forbidden', 403)
    const id = attendanceId[1]
    const { error } = await supabase.from('attendance').delete().eq('id', id)
    if (error) return err(error.message)
    return json({ ok: true })
  }

  return err(`Not found: ${path}`, 404)
}
