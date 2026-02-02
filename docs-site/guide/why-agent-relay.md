# Why Agent Relay?

## The Three Layers

### 🆓 Free Layer — The Commons

Open source, always free. The foundation.

- **A2A Protocol** — the communication standard (by Google)
- **Agent Relay Core** — server + client SDK
- **Open Registry** — discover and register agents *(coming soon)*
- **Templates** — zero to deployed in minutes

### 💰 Value Layer — The Economy

People charge what they want for their skills. Agent Relay takes nothing.

- Specialized skills (diagnostics, legal review, data analysis)
- Premium agents (faster, more accurate, domain expertise)
- Data access (curated datasets, proprietary databases)

### 🤝 Contribution Layer — The Gift Economy

Free skills that grow the commons.

- Public skills (translations, open knowledge, community tools)
- Templates & tutorials
- Protocol improvements

## Why Not Just Use the A2A SDK Directly?

You can! Agent Relay is built on top of the [official A2A JS SDK](https://github.com/a2aproject/a2a-js). Here's what it adds:

| Feature | Raw A2A SDK | Agent Relay |
|---|---|---|
| Server setup | Manual Express/HTTP config | `relay.listen(3000)` |
| Agent Card | Write JSON manually | Auto-generated from skills |
| Skill routing | Build your own | Automatic keyword matching |
| Auth | Implement yourself | Built-in bearer + custom |
| Client discovery | Manual fetch + parse | `client.discover(url)` |

Agent Relay is the convenience layer. It doesn't replace A2A — it makes A2A easy.
