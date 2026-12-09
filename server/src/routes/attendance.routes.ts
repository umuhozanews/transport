import { Router } from 'express'
import { prisma } from '../lib/prisma.js'
import { writeAudit } from '../lib/helpers.js'
import { requireAuth, requireRoles, type AuthRequest } from '../middleware/auth.js'

const router = Router()

function attendanceToDto(a: {
  id: string
  captainName: string
  date: string
  checkInTime: string
  status: string
  busAssigned: string
}) {
  return {
    id: a.id,
    captainName: a.captainName,
    date: a.date,
    checkInTime: a.checkInTime,
    status: a.status as 'Present' | 'Late' | 'Absent',
    busAssigned: a.busAssigned,
  }
}

// GET /api/attendance?date=YYYY-MM-DD
router.get('/', requireAuth, async (req, res) => {
  const date = (req.query.date as string) ?? new Date().toISOString().slice(0, 10)
  const records = await prisma.attendance.findMany({
    where: { date },
    orderBy: { createdAt: 'asc' },
  })
  res.json(records.map(attendanceToDto))
})

// POST /api/attendance
router.post('/', requireAuth, requireRoles('admin'), async (req: AuthRequest, res) => {
  const { captainName, date, checkInTime, status, busAssigned } = req.body
  if (!captainName || !date || !checkInTime) {
    return res.status(400).json({ error: 'captainName, date, and checkInTime are required.' })
  }

  const existing = await prisma.attendance.findFirst({ where: { captainName, date } })
  if (existing) return res.status(409).json({ error: 'Attendance already recorded for this driver today.' })

  const record = await prisma.attendance.create({
    data: {
      captainName,
      date,
      checkInTime,
      status: status ?? 'Present',
      busAssigned: busAssigned ?? '—',
    },
  })
  await writeAudit(req.user!.name, 'Created', 'Captain', `Attendance recorded for ${captainName} on ${date}`)
  res.status(201).json(attendanceToDto(record))
})

// PUT /api/attendance/:id
router.put('/:id', requireAuth, requireRoles('admin'), async (req: AuthRequest, res) => {
  const { id } = req.params
  const { checkInTime, status, busAssigned } = req.body

  const existing = await prisma.attendance.findUnique({ where: { id } })
  if (!existing) return res.status(404).json({ error: 'Attendance record not found.' })

  const updated = await prisma.attendance.update({
    where: { id },
    data: {
      ...(checkInTime !== undefined && { checkInTime }),
      ...(status !== undefined && { status }),
      ...(busAssigned !== undefined && { busAssigned }),
    },
  })
  await writeAudit(req.user!.name, 'Updated', 'Captain', `Attendance updated for ${existing.captainName} on ${existing.date}`)
  res.json(attendanceToDto(updated))
})

// DELETE /api/attendance/:id
router.delete('/:id', requireAuth, requireRoles('admin'), async (req: AuthRequest, res) => {
  const { id } = req.params
  const existing = await prisma.attendance.findUnique({ where: { id } })
  if (!existing) return res.status(404).json({ error: 'Attendance record not found.' })

  await prisma.attendance.delete({ where: { id } })
  await writeAudit(req.user!.name, 'Deleted', 'Captain', `Attendance removed for ${existing.captainName} on ${existing.date}`)
  res.json({ ok: true })
})

export default router
