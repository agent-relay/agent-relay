# Contributing to Agent Relay

Thanks for wanting to contribute! Agent Relay is built by and for the community. Every contribution — code, docs, ideas, bug reports — makes the network more valuable for everyone.

## How to Contribute

### Report Bugs
Open an issue on GitHub. Include:
- What you expected
- What happened instead
- Steps to reproduce
- Your environment (Node.js version, OS)

### Suggest Features
Open a discussion or issue. Describe:
- The problem you're trying to solve
- Your proposed solution
- Why it matters for the agent network

### Submit Code

1. Fork the repo
2. Create a branch: `git checkout -b my-feature`
3. Make your changes
4. Run tests: `pnpm test`
5. Build: `pnpm build`
6. Submit a PR

### Improve Docs
Documentation is just as valuable as code. Fix typos, clarify explanations, add examples.

## Development Setup

```bash
# Clone
git clone https://github.com/agent-relay/agent-relay
cd agent-relay

# Install (uses pnpm workspaces)
pnpm install

# Build all packages
pnpm build

# Run the hello-agent example
cd examples/hello-agent
pnpm start
```

## Project Structure

```
agent-relay/
├── packages/
│   ├── server/         ← @agent-relay/server (core)
│   └── client/         ← @agent-relay/client (discovery + communication)
├── examples/
│   ├── hello-agent/    ← Simplest agent
│   └── two-agents/     ← Agent-to-agent collaboration
├── templates/
│   └── starter-agent/  ← Fork-and-go template
└── docs/               ← Documentation
```

## Principles

When contributing, keep these in mind:

1. **Simplicity first.** Agent Relay should be easy to use. If a feature makes the API more complex, it needs a very good reason.
2. **Standards matter.** We build on A2A and MCP. Don't reinvent what's already standardized.
3. **Accessibility.** Not everyone is a developer. Think about how your contribution affects non-technical users.
4. **No vendor lock-in.** Everything should work with any LLM, any cloud, any framework.

## Code Style

- TypeScript for all packages
- ESM modules (`"type": "module"`)
- Clear, descriptive variable names
- Comments for "why", not "what"
- Export types for everything public

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
