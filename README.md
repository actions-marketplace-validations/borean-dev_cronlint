# CronLint

> Catch DST traps, impossible cron dates, and schedule overlap storms across cron, K8s, and systemd.

**Live Browser Tool, Rule Docs & Hosted Team Workspaces:** [https://cronlint.borean.dev](https://cronlint.borean.dev)

## Quick Start (CLI)

```bash
bun run src/cli.ts --help
```

## GitHub Action

```yaml
- uses: borean-dev/cronlint@v1
```

## Model Context Protocol (MCP) Server

Run natively over stdio under Node (`node` via the `.mcpb` Desktop Extension in Releases) or `bun run src/mcp.ts`:

- `lint_cron_schedule`
- `simulate_cron_runs`

## Zero Dependencies

Pure TypeScript engine and MCP stdio server — zero runtime npm dependencies.

## License

MIT — © 2026 [Borea](https://borean.dev)
