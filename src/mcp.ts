import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'
import { analyze } from './engine/index.ts'

const inputSchema = { type: 'object', required: ['cron'], properties: {
  cron: { type: 'string', description: 'Five fields, cron alias or OnCalendar= expression' },
  timezone: { type: 'string', description: 'IANA timezone' }, from: { type: 'string', description: 'Exclusive ISO timestamp' },
  duration: { type: 'number', minimum: 0, description: 'Runtime in minutes' }, count: { type: 'integer', minimum: 1, maximum: 100 },
  kind: { enum: ['cron', 'github', 'kubernetes', 'systemd'] }, concurrencyPolicy: { enum: ['Allow', 'Forbid', 'Replace'] }, startingDeadlineSeconds: { type: 'integer' },
} }
const tools = [
  { name: 'lint_cron_schedule', description: 'Check schedule syntax, DST, date and concurrency risks.', inputSchema },
  { name: 'simulate_cron_runs', description: 'List upcoming UTC and local runs with offsets.', inputSchema },
]
export function serveMcp() {
  createInterface({ input: process.stdin, crlfDelay: Infinity }).on('line', line => {
    let request
    try { request = JSON.parse(line) } catch {
      console.log(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }))
      return
    }
    const { id, method, params } = request ?? {}
    if (id === undefined) return
    const reply = { id, jsonrpc: '2.0' }
    let result
    if (method === 'initialize') result = { protocolVersion: ['2024-11-05','2025-03-26','2025-06-18','2025-11-25'].includes(params?.protocolVersion) ? params.protocolVersion : '2025-06-18', capabilities: { tools: {} }, serverInfo: { name: 'cronlint', version: '1.0.0' } }
    else if (method === 'ping') result = {}
    else if (method === 'tools/list') result = { tools }
    else if (method === 'tools/call' && tools.some(t => t.name === params?.name)) {
      try {
        const a = params.arguments
        if (typeof a?.cron !== 'string') throw new Error('cron must be a string')
        const { jobs, findings } = analyze([a], a.from ?? Date.now(), undefined, a.count)
        const job = jobs[0]
        const simulation = params.name === 'simulate_cron_runs'
        const data = simulation && job.runs.length ? job.runs : { explanation: job.explanation, findings }
        result = { content: [{ type: 'text', text: JSON.stringify(data) }], isError: simulation && !job.runs.length }
      } catch (err) {
        result = { isError: true, content: [{ type: 'text', text: err instanceof Error ? err.message : 'Invalid arguments' }] }
      }
    } else {
      console.log(JSON.stringify({ ...reply, error: { code: method === 'tools/call' ? -32602 : -32601, message: 'Unknown tool or method' } }))
      return
    }
    console.log(JSON.stringify({ ...reply, result }))
  })
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) serveMcp()
