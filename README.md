# Forge Monorepo

This monorepo contains Forge apps and packages managed with [Turborepo](https://turbo.build/repo).

See [developer.atlassian.com/platform/forge/](https://developer.atlassian.com/platform/forge) for documentation and tutorials explaining Forge.

## Structure

```
├── apps/
│   ├── forge/          # Forge app with Jira agent assignment
│   └── remote/         # Remote backend service stub
├── packages/
│   └── forge-ahead/    # Library for working with Atlassian Forge
└── turbo.json          # Turborepo configuration
```

## Requirements

- Node.js >= 20
- npm >= 10
- [Forge CLI](https://developer.atlassian.com/platform/forge/set-up-forge/)

See [Set up Forge](https://developer.atlassian.com/platform/forge/set-up-forge/) for instructions to get set up.

## Quick Start

### Install Dependencies

```bash
npm install
```

### Build All Packages

```bash
npm run build
```

### Run Tests

```bash
npm run test
```

### Development

```bash
npm run dev
```

### Linting & Formatting

```bash
# Check code quality
npm run check

# Lint code
npm run lint

# Format code
npm run format
```

## Working with Turbo

Turborepo intelligently manages task execution across the monorepo with caching and parallelization.

### Run Commands in Specific Workspaces

```bash
# Run build only in forge app
turbo run build --filter=explore-jira-agent-assigment

# Run tests only in forge-ahead package
turbo run test --filter=forge-ahead
```

### Clear Turbo Cache

```bash
turbo run build --force
```

### Available Scripts

All scripts can be run from the root:

- `npm run build` - Build all packages and apps
- `npm run dev` - Run development mode
- `npm run test` - Run all tests
- `npm run lint` - Lint all packages
- `npm run format` - Format all code
- `npm run check` - Run all checks (lint, format, typecheck)
- `npm run typecheck` - Type check all packages
- `npm run clean` - Clean all build outputs

## Deploying Forge Apps

Navigate to the specific app directory to use Forge CLI commands:

```bash
cd apps/forge

# Deploy the app
forge deploy

# Install on a site
forge install

# Develop with tunneling
forge tunnel
```

### Notes
- Use the `forge deploy` command when you want to persist code changes.
- Use the `forge install` command when you want to install the app on a new site.
- Once the app is installed on a site, the site picks up the new app changes you deploy without needing to rerun the install command.

## Support

See [Get help](https://developer.atlassian.com/platform/forge/get-help/) for how to get help and provide feedback.
