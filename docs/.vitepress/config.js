import { defineConfig } from 'vitepress'

export default defineConfig({
  // GitHub Pages serves the docs at /nativesheet/docs/; local dev stays at /.
  base: process.env.DOCS_BASE || '/',
  title: 'NativeSheet',
  description: 'Open-source (MIT) spreadsheet datagrid for HTML, React and Vue, with Excel formulas.',
  vite: { define: { 'process.env.NODE_ENV': '"production"' } },
  themeConfig: {
    nav: [
      { text: 'Guide', link: '/guide/getting-started' },
      { text: 'API', link: '/api' },
    ],
    sidebar: [
      {
        text: 'Start',
        items: [
          { text: 'Getting started', link: '/guide/getting-started' },
          { text: 'Plain HTML', link: '/guide/html' },
          { text: 'React', link: '/guide/react' },
          { text: 'Vue', link: '/guide/vue' },
          { text: 'JavaScript', link: '/guide/javascript' },
        ],
      },
      {
        text: 'Features',
        items: [
          { text: 'Columns and cell types', link: '/guide/columns' },
          { text: 'Saving changes', link: '/guide/saving' },
          { text: 'Formulas', link: '/guide/formulas' },
          { text: 'Editing, keyboard, clipboard', link: '/guide/editing' },
          { text: 'Plugins', link: '/guide/plugins' },
          { text: 'Theming', link: '/guide/theming' },
        ],
      },
      { text: 'Reference', items: [{ text: 'API', link: '/api' }] },
    ],
    socialLinks: [{ icon: 'github', link: 'https://github.com/expresspixel/nativesheet' }],
    footer: { message: 'Released under the MIT License.' },
  },
})
