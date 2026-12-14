import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [
    viteSingleFile(),
    {
      name: 'three-license',
      apply: 'build',
      transformIndexHtml(html) {
        const license = readFileSync(join('node_modules', 'three', 'LICENSE'), 'utf8')
        return html.replace('</head>', `<!--\n${license}-->\n</head>`)
      },
    },
  ],
  build: { target: 'es2022' },
})
