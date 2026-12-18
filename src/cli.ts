#!/usr/bin/env bun
import { readFileSync } from 'node:fs'
import { analyze, extractSchedules, type Schedule } from './engine/index.ts'
import { format, formats } from './engine/format.ts'
import { serveMcp } from './mcp.ts'

const usage = `cronlint check <files...> [--tz UTC] [--duration minutes] [--from ISO] [--format ${formats.join('|')}] [--fail-on error|warning|never]
cronlint check --cron '0 2 * * *' --tz America/New_York
cronlint mcp`
function check(args: string[]) {
  let tz: string | undefined, duration: number | undefined, from: string | number = Date.now(), output = 'text', threshold = 'error'
  const schedules: Schedule[] = [], paths = new Set<string>()
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]
    if (arg.startsWith('--') && !args[i + 1]) throw new Error(usage)
    switch (arg) {
      case '--tz': tz = args[++i]; break
      case '--from': from = args[++i]; break
      case '--duration': duration = Number(args[++i]); break
      case '--format': output = args[++i]; break
      case '--fail-on': threshold = args[++i]; break
      case '--cron': schedules.push({ cron: args[++i] }); break
      default:
        if (arg.startsWith('-') && arg !== '-') throw new Error(usage)
        if (arg.includes('*')) for (const path of new Bun.Glob(arg).scanSync({ dot: true })) paths.add(path)
        else paths.add(arg)
    }
  }
  if (!formats.includes(output) || !['error', 'warning', 'never'].includes(threshold)) throw new Error(usage)
  for (const s of schedules) s.duration = duration
  for (const path of paths) schedules.push(...extractSchedules(readFileSync(path === '-' ? 0 : path, 'utf8'), path, duration))
  if (!schedules.length) throw new Error('No schedules found.\n' + usage)
  const report = analyze(schedules, from, tz)
  console.log(format(report, output))
  if (threshold !== 'never' && report.findings.some(f => threshold === 'warning' || f.severity === 'error')) process.exitCode = 1
}
const [task, ...args] = process.argv.slice(2)
try {
  if (task === 'mcp') serveMcp()
  else if (task === 'check') check(args)
  else { console.log(usage); if (task !== '--help') process.exitCode = 2 }
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Check failed')
  process.exitCode = 2
}
