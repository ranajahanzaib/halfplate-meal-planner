# Contributing

Contributions are welcome. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Development

Install Node.js 22 or newer and pnpm 10. Fork and clone the repository, then run

```sh
pnpm install
pnpm dev
```

Create a branch for your change. Include tests for new behavior and run the checks before opening a pull request.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

For browser tests, install Chromium with `pnpm exec playwright install chromium`, then run `pnpm test:e2e`.

Use a descriptive Conventional Commit message, such as `fix: preserve grocery quantities`. Explain the change and its purpose in the pull request. Include reproduction steps and relevant environment details in bug reports.

Report vulnerabilities through the private channel described in [SECURITY.md](.github/SECURITY.md).
