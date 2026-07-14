import { Hono } from 'hono'
import { z } from 'zod'
import { all, get, run } from '../db'
import { badRequest, notFound } from '../lib/errors'
import { newId, nowIso } from '../lib/id'
import { requireAuth, type AuthVariables } from '../middleware/auth'

export const salesRoutes = new Hono<{ Variables: AuthVariables }>()
salesRoutes.use('*', requireAuth)

// —— Batches ——
salesRoutes.get('/batches', (c) => {
  const ownerId = c.get('userId')
  const rows = all<Record<string, unknown>>(
    'SELECT * FROM sales_batches WHERE owner_id = ? ORDER BY harvest_date DESC',
    [ownerId],
  )
  const items = rows.map(mapBatch)
  return c.json({ items, total: items.length })
})

salesRoutes.post('/batches', async (c) => {
  const ownerId = c.get('userId')
  const body = z
    .object({
      plotId: z.string().optional().nullable(),
      batchNo: z.string().min(1),
      harvestDate: z.string().min(1),
      variety: z.string().optional().nullable(),
      grade: z.string().optional().nullable(),
      maturity: z.string().optional().nullable(),
      destination: z.string().optional().nullable(),
      weightKg: z.number().nonnegative(),
      unitPrice: z.number().optional().nullable(),
      postHarvest: z.string().optional().nullable(),
      status: z.string().optional(),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('批次参数不正确')

  const id = newId('batch')
  const amount =
    body.data.unitPrice != null
      ? body.data.weightKg * body.data.unitPrice
      : null
  const createdAt = nowIso()
  run(
    `INSERT INTO sales_batches (
      id, owner_id, plot_id, batch_no, harvest_date, variety, grade, maturity, destination,
      weight_kg, unit_price, amount, post_harvest, status, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      body.data.plotId ?? null,
      body.data.batchNo,
      body.data.harvestDate,
      body.data.variety ?? null,
      body.data.grade ?? null,
      body.data.maturity ?? null,
      body.data.destination ?? null,
      body.data.weightKg,
      body.data.unitPrice ?? null,
      amount,
      body.data.postHarvest ?? null,
      body.data.status ?? 'stored',
      body.data.notes ?? null,
      createdAt,
    ],
  )
  return c.json(mapBatch(get('SELECT * FROM sales_batches WHERE id = ?', [id])!), 201)
})

salesRoutes.delete('/batches/:id', (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const row = get('SELECT id FROM sales_batches WHERE id = ? AND owner_id = ?', [id, ownerId])
  if (!row) throw notFound('批次不存在')
  run('DELETE FROM sales_batches WHERE id = ?', [id])
  return c.body(null, 204)
})

// —— Customers (channels) ——
salesRoutes.get('/customers', (c) => {
  const ownerId = c.get('userId')
  const rows = all<Record<string, unknown>>(
    'SELECT * FROM customers WHERE owner_id = ? ORDER BY created_at DESC',
    [ownerId],
  )
  return c.json({ items: rows.map(mapCustomer), total: rows.length })
})

salesRoutes.post('/customers', async (c) => {
  const ownerId = c.get('userId')
  const body = z
    .object({
      name: z.string().min(1),
      type: z.string().optional().nullable(),
      contact: z.string().optional().nullable(),
      phone: z.string().optional().nullable(),
      address: z.string().optional().nullable(),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('客户参数不正确')
  const id = newId('cust')
  const createdAt = nowIso()
  run(
    `INSERT INTO customers (id, owner_id, name, type, contact, phone, address, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      body.data.name,
      body.data.type ?? null,
      body.data.contact ?? null,
      body.data.phone ?? null,
      body.data.address ?? null,
      body.data.notes ?? null,
      createdAt,
    ],
  )
  return c.json(mapCustomer(get('SELECT * FROM customers WHERE id = ?', [id])!), 201)
})

salesRoutes.delete('/customers/:id', (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const row = get('SELECT id FROM customers WHERE id = ? AND owner_id = ?', [id, ownerId])
  if (!row) throw notFound('客户不存在')
  run('DELETE FROM customers WHERE id = ?', [id])
  return c.body(null, 204)
})

// —— Orders ——
salesRoutes.get('/orders', (c) => {
  const ownerId = c.get('userId')
  const rows = all<Record<string, unknown>>(
    `SELECT o.*, c.name AS customer_name
     FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id
     WHERE o.owner_id = ?
     ORDER BY o.order_date DESC`,
    [ownerId],
  )
  return c.json({ items: rows.map(mapOrder), total: rows.length })
})

salesRoutes.post('/orders', async (c) => {
  const ownerId = c.get('userId')
  const body = z
    .object({
      orderNo: z.string().min(1),
      customerId: z.string().optional().nullable(),
      batchId: z.string().optional().nullable(),
      status: z.enum(['pending', 'shipped', 'paid', 'cancelled']).optional(),
      amount: z.number().nonnegative(),
      paidAmount: z.number().nonnegative().optional(),
      orderDate: z.string().min(1),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('订单参数不正确')

  const id = newId('order')
  const status = body.data.status ?? 'pending'
  const paidAmount = body.data.paidAmount ?? (status === 'paid' ? body.data.amount : 0)
  const paidAt = status === 'paid' ? nowIso().slice(0, 10) : null
  const createdAt = nowIso()
  run(
    `INSERT INTO orders (
      id, owner_id, order_no, customer_id, batch_id, status, amount, paid_amount, order_date, paid_at, notes, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      body.data.orderNo,
      body.data.customerId ?? null,
      body.data.batchId ?? null,
      status,
      body.data.amount,
      paidAmount,
      body.data.orderDate,
      paidAt,
      body.data.notes ?? null,
      createdAt,
    ],
  )
  const row = get<Record<string, unknown>>(
    `SELECT o.*, c.name AS customer_name FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?`,
    [id],
  )!
  return c.json(mapOrder(row), 201)
})

salesRoutes.put('/orders/:id', async (c) => {
  const ownerId = c.get('userId')
  const id = c.req.param('id')
  const existing = get<Record<string, unknown>>(
    'SELECT * FROM orders WHERE id = ? AND owner_id = ?',
    [id, ownerId],
  )
  if (!existing) throw notFound('订单不存在')

  const body = z
    .object({
      status: z.enum(['pending', 'shipped', 'paid', 'cancelled']).optional(),
      paidAmount: z.number().optional(),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('订单参数不正确')

  const status = body.data.status ?? String(existing.status)
  let paidAmount =
    body.data.paidAmount ?? Number(existing.paid_amount ?? 0)
  let paidAt = existing.paid_at as string | null
  if (status === 'paid') {
    paidAmount = paidAmount || Number(existing.amount)
    paidAt = paidAt || nowIso().slice(0, 10)
  }

  run(
    'UPDATE orders SET status = ?, paid_amount = ?, paid_at = ?, notes = ? WHERE id = ?',
    [
      status,
      paidAmount,
      paidAt,
      body.data.notes === undefined ? existing.notes : body.data.notes,
      id,
    ],
  )
  const row = get<Record<string, unknown>>(
    `SELECT o.*, c.name AS customer_name FROM orders o
     LEFT JOIN customers c ON c.id = o.customer_id WHERE o.id = ?`,
    [id],
  )!
  return c.json(mapOrder(row))
})

// —— Prices ——
salesRoutes.get('/prices', (c) => {
  const ownerId = c.get('userId')
  const rows = all<Record<string, unknown>>(
    'SELECT * FROM price_quotes WHERE owner_id = ? ORDER BY quote_date DESC',
    [ownerId],
  )
  return c.json({ items: rows.map(mapPrice), total: rows.length })
})

salesRoutes.post('/prices', async (c) => {
  const ownerId = c.get('userId')
  const body = z
    .object({
      variety: z.string().min(1),
      grade: z.string().optional().nullable(),
      channel: z.string().optional().nullable(),
      price: z.number().nonnegative(),
      unit: z.string().optional(),
      quoteDate: z.string().min(1),
      source: z.string().optional().nullable(),
      notes: z.string().optional().nullable(),
    })
    .safeParse(await c.req.json())
  if (!body.success) throw badRequest('行情参数不正确')
  const id = newId('pq')
  run(
    `INSERT INTO price_quotes (id, owner_id, variety, grade, channel, price, unit, quote_date, source, notes)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      ownerId,
      body.data.variety,
      body.data.grade ?? null,
      body.data.channel ?? null,
      body.data.price,
      body.data.unit ?? '元/kg',
      body.data.quoteDate,
      body.data.source ?? null,
      body.data.notes ?? null,
    ],
  )
  return c.json(mapPrice(get('SELECT * FROM price_quotes WHERE id = ?', [id])!), 201)
})

// —— Reports ——
salesRoutes.get('/reports', (c) => {
  const ownerId = c.get('userId')
  const batches = all<{
    variety: string | null
    destination: string | null
    weight_kg: number
    amount: number | null
    harvest_date: string
  }>(
    'SELECT variety, destination, weight_kg, amount, harvest_date FROM sales_batches WHERE owner_id = ?',
    [ownerId],
  )
  const orders = all<{ amount: number; paid_amount: number }>(
    'SELECT amount, paid_amount FROM orders WHERE owner_id = ?',
    [ownerId],
  )

  const totalWeightKg = batches.reduce((s, b) => s + Number(b.weight_kg || 0), 0)
  const totalAmount = batches.reduce((s, b) => s + Number(b.amount || 0), 0)
  const paidAmount = orders.reduce((s, o) => s + Number(o.paid_amount || 0), 0)

  const destMap = new Map<string, { weightKg: number; amount: number }>()
  const varMap = new Map<string, { weightKg: number; amount: number }>()
  const monthMap = new Map<string, { weightKg: number; amount: number }>()

  for (const b of batches) {
    const dest = b.destination || 'other'
    const variety = b.variety || '未填品种'
    const month = b.harvest_date.slice(0, 7)
    const w = Number(b.weight_kg || 0)
    const a = Number(b.amount || 0)
    const d = destMap.get(dest) || { weightKg: 0, amount: 0 }
    d.weightKg += w
    d.amount += a
    destMap.set(dest, d)
    const v = varMap.get(variety) || { weightKg: 0, amount: 0 }
    v.weightKg += w
    v.amount += a
    varMap.set(variety, v)
    const m = monthMap.get(month) || { weightKg: 0, amount: 0 }
    m.weightKg += w
    m.amount += a
    monthMap.set(month, m)
  }

  return c.json({
    totalWeightKg,
    totalAmount,
    batchCount: batches.length,
    orderCount: orders.length,
    paidAmount,
    byDestination: [...destMap.entries()].map(([name, v]) => ({ name, ...v })),
    byVariety: [...varMap.entries()].map(([name, v]) => ({ name, ...v })),
    monthly: [...monthMap.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, v]) => ({ month, ...v })),
  })
})

function mapBatch(row: Record<string, unknown>) {
  return {
    id: row.id,
    plotId: row.plot_id || undefined,
    batchNo: row.batch_no,
    harvestDate: row.harvest_date,
    variety: row.variety || undefined,
    grade: row.grade || undefined,
    maturity: row.maturity || undefined,
    destination: row.destination || undefined,
    weightKg: Number(row.weight_kg || 0),
    unitPrice: row.unit_price != null ? Number(row.unit_price) : undefined,
    amount: row.amount != null ? Number(row.amount) : undefined,
    postHarvest: row.post_harvest || undefined,
    status: String(row.status),
    notes: row.notes || undefined,
    createdAt: row.created_at,
  }
}

function mapCustomer(row: Record<string, unknown>) {
  return {
    id: row.id,
    name: row.name,
    type: row.type || undefined,
    contact: row.contact || undefined,
    phone: row.phone || undefined,
    address: row.address || undefined,
    notes: row.notes || undefined,
    createdAt: row.created_at,
  }
}

function mapOrder(row: Record<string, unknown>) {
  return {
    id: row.id,
    orderNo: row.order_no,
    customerId: row.customer_id || undefined,
    customerName: row.customer_name || undefined,
    batchId: row.batch_id || undefined,
    status: row.status,
    amount: Number(row.amount || 0),
    paidAmount: Number(row.paid_amount || 0),
    orderDate: row.order_date,
    paidAt: row.paid_at || undefined,
    notes: row.notes || undefined,
    createdAt: row.created_at,
  }
}

function mapPrice(row: Record<string, unknown>) {
  return {
    id: row.id,
    variety: row.variety,
    grade: row.grade || undefined,
    channel: row.channel || undefined,
    price: Number(row.price),
    unit: row.unit || '元/kg',
    quoteDate: row.quote_date,
    source: row.source || undefined,
    notes: row.notes || undefined,
  }
}
