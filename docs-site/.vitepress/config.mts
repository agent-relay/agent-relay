import { defineConfig } from 'vitepress'

export default defineConfig({
  title: 'Agent Relay',
  description: 'The open infrastructure for the agent economy',
  base: '/agent-relay/',
  
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/logo.svg' }],
  ],

  themeConfig: {
    logo: '/logo.svg',

    nav: [
      { text: 'Guide', link: '/guide/what-is-agent-relay' },
      { text: 'API', link: '/api/server' },
      { text: 'Examples', link: '/examples/hello-agent' },
      {
        text: 'v0.1.0',
        items: [
          { text: 'Changelog', link: '/changelog' },
          { text: 'npm', link: 'https://www.npmjs.com/package/@a2a-relay/server' },
        ],
      },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Introduction',
          items: [
            { text: 'What is Agent Relay?', link: '/guide/what-is-agent-relay' },
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: 'Why Agent Relay?', link: '/guide/why-agent-relay' },
          ],
        },
        {
          text: 'Core Concepts',
          items: [
            { text: 'Skills', link: '/guide/skills' },
            { text: 'Agent Cards', link: '/guide/agent-cards' },
            { text: 'Authentication', link: '/guide/authentication' },
            { text: 'Agent-to-Agent', link: '/guide/agent-to-agent' },
          ],
        },
        {
          text: 'Deploy',
          items: [
            { text: 'Deployment', link: '/guide/deployment' },
          ],
        },
      ],
      '/api/': [
        {
          text: 'API Reference',
          items: [
            { text: '@a2a-relay/server', link: '/api/server' },
            { text: '@a2a-relay/client', link: '/api/client' },
            { text: 'Types', link: '/api/types' },
          ],
        },
      ],
      '/examples/': [
        {
          text: 'Examples',
          items: [
            { text: 'Hello Agent', link: '/examples/hello-agent' },
            { text: 'Two Agents Talking', link: '/examples/two-agents' },
            { text: 'LLM-Powered Agent', link: '/examples/llm-agent' },
          ],
        },
      ],
    },

    socialLinks: [
      { icon: 'github', link: 'https://github.com/agent-relay/agent-relay' },
      { icon: 'npm', link: 'https://www.npmjs.com/package/@a2a-relay/server' },
    ],

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Built by the community.',
    },

    search: {
      provider: 'local',
    },

    editLink: {
      pattern: 'https://github.com/agent-relay/agent-relay/edit/main/docs-site/:path',
      text: 'Edit this page on GitHub',
    },
  },
})
