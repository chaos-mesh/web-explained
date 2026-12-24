import { appendFile, writeFile } from 'node:fs/promises'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vitest/config'
import adapter from '@sveltejs/adapter-static'
import { sveltekit } from '@sveltejs/kit/vite'

// Local builds stay portable. A published build needs absolute URLs for social previews and crawlers.
const site = process.env.PUBLIC_SITE_URL ? new URL(process.env.PUBLIC_SITE_URL) : undefined
if (site && (!['https:', 'http:'].includes(site.protocol) || site.href !== site.origin + '/')) {
  throw new Error('PUBLIC_SITE_URL must be an HTTP(S) origin without a path, credentials, query or fragment')
}
const output = 'build'
const staticSite = adapter({ pages: output })

export default defineConfig({
  define: { __SITE_ORIGIN__: JSON.stringify(site?.origin ?? '') },
  plugins: [
    tailwindcss(),
    sveltekit({
      compilerOptions: {
        // Force runes mode for the project, except for libraries. Can be removed in svelte 6.
        runes: ({ filename }) => (filename.split(/[/\\]/).includes('node_modules') ? undefined : true),
      },
      adapter: {
        ...staticSite,
        async adapt(builder) {
          await staticSite.adapt(builder)
          if (!site) return
          const urls = [...builder.prerendered.pages.keys()]
            .sort()
            .map((path) => '  <url><loc>' + new URL(path, site).href.replaceAll('&', '&amp;') + '</loc></url>')
          const sitemap = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            ...urls,
            '</urlset>',
            '',
          ].join('\n')
          await writeFile(output + '/sitemap.xml', sitemap)
          await appendFile(output + '/robots.txt', 'Sitemap: ' + site.origin + '/sitemap.xml\n')
        },
      },
    }),
  ],
  test: {
    expect: { requireAssertions: true },
    include: ['src/**/*.{test,spec}.{js,ts}'],
    exclude: ['src/**/*.svelte.{test,spec}.{js,ts}'],
  },
})
