# Partner Portal Agent

[![Apache 2.0 license](https://img.shields.io/badge/license-Apache%202.0-blue.svg?style=flat-square)](LICENSE)

A Rovo agent that enables AI-powered search and retrieval of content from the Partner Portal. This agent integrates with Atlassian Rovo to provide natural language access to Partner Portal documentation and resources using Confluence CQL.

## Features

- **Search Partner Portal**: Use natural language to search for content in the Partner Portal
- **Confluence Integration**: Leverages Confluence CQL for powerful content queries
- **Rovo Integration**: Seamlessly integrated with Atlassian's Rovo AI assistant
- **Content Retrieval**: Returns page titles, content, and metadata

## Getting Started

### Prerequisites

- Node.js 24.x or later
- npm 10.x or later
- Atlassian Forge account and CLI

### Installation

1. Clone this repository
2. Install dependencies:

```bash
npm install
```

### Building and Testing

```bash
# Build the project
npm run build

# Run tests
npm run test

# Format code
npm run format

# Lint code
npm run lint
```

### Deployment

Deploy the app to a Forge environment:

```bash
forge deploy --non-interactive -e development
```

Then install it to your Atlassian site:

```bash
forge install --non-interactive --site <your-site-url> --product confluence --environment development
```

## How It Works

The Partner Portal Agent works through:

1. **Rovo Integration**: Users interact with the agent through Rovo's chat interface
2. **Search Action**: The agent accepts search queries and converts them to Confluence CQL
3. **Content Retrieval**: Uses the Confluence API to fetch matching content
4. **Response**: Returns relevant results with page titles, content, and metadata

## Usage Example

Users can ask the agent questions like:
- "Search the Partner Portal for pages about Rovo"
- "Find documentation on Forge deployment"
- "Look up integration guides"

## Development

### Project Structure

```
src/
  ├── index.ts           - Main handler for the search action
  └── actionpayload.ts   - Generated types for action inputs
prompts/
  └── agent-instructions.md - Agent behavior and instructions
test/
  └── index.test.ts      - Test suite
```

### Generating Action Types

After updating the manifest with new action inputs:

```bash
npm run types
```

This generates the `src/actionpayload.ts` file with proper TypeScript types.

## Documentation

- **[CONTRIBUTING.md](CONTRIBUTING.md)** - Guidelines for contributing
- **[LICENSE](LICENSE)** - Apache 2.0 license

## Resources

- **Atlassian Forge**: [Official documentation](https://developer.atlassian.com/cloud/forge/overview/)
- **Rovo**: [Learn about Atlassian's AI assistant](https://www.atlassian.com/software/rovo)
- **Community**: Questions? Ask in [the Atlassian developer community](https://community.developer.atlassian.com/c/rovo/138)

## Contributions

Contributions are welcome! Please see [CONTRIBUTING.md](CONTRIBUTING.md) for details.

## License

Copyright (c) 2026 Atlassian US., Inc.
Apache 2.0 licensed, see [LICENSE](LICENSE) file.

[![With ❤️ from Atlassian](https://raw.githubusercontent.com/atlassian-internal/oss-assets/master/banner-with-thanks-light.png)](https://www.atlassian.com)
