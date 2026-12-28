import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: {
    port: 5173,
    proxy: {
      '/api/github': {
        target: 'https://github-stats.tashif.codes',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/github/, ''),
      },
      '/api/leetcode': {
        target: 'https://leetcode-stats.tashif.codes',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/leetcode/, ''),
      },
      '/api/codeforces': {
        target: 'https://codeforces-stats.tashif.codes',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/codeforces/, ''),
      },
      '/api/gfg': {
        target: 'https://gfg-stats.tashif.codes',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/gfg/, ''),
      },
      '/api/codechef': {
        target: 'https://codechef-stats.tashif.codes',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/codechef/, ''),
      },
      '/api/hackerrank': {
        target: 'https://hackerrank-stats.tashif.codes',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/hackerrank/, ''),
      },
      '/api/tuf': {
        target: 'https://tuf-stats.tashif.codes',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api\/tuf/, ''),
      },
      '/ph': {
        target: 'https://eu.i.posthog.com',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/ph/, ''),
      },
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Changes only when these packages are upgraded, so returning
            // visitors keep it cached across deploys.
            {
              name: 'vendor',
              test: /node_modules\/(react|react-dom|scheduler|@tanstack)\//,
              priority: 2,
            },
            // UI shared by the stats pages. Without this each icon and small
            // component becomes its own request.
            {
              name: 'stats-ui',
              test: /src\/(components|api|hooks|lib)\/|node_modules\/(lucide-react|@radix-ui|@icons-pack)\//,
              minShareCount: 5,
              priority: 1,
            },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
