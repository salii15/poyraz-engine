import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'SAMEORIGIN',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'geolocation=(), microphone=(), payment=(), usb=(), xr-spatial-tracking=(self)',
}

export default defineConfig({
  base: './',
  plugins: [react()],
  server: { headers: securityHeaders },
  preview: { headers: securityHeaders },
  resolve: { dedupe: ['three', 'react', 'react-dom'] },
  build: {
    target: ['es2022', 'safari16'],
    assetsInlineLimit: 0,
    cssCodeSplit: true,
    sourcemap: false,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'blueprint-flow', test: /[\\/]node_modules[\\/]@xyflow[\\/]/ },
            { name: 'icons', test: /[\\/]node_modules[\\/]lucide-react[\\/]/ },
            { name: 'schema', test: /[\\/]node_modules[\\/]zod[\\/]/ },
            { name: 'physics', test: /cannon-es[\\/]/ },
            { name: 'three-core', test: /three\.core\.js$/ },
            { name: 'three-webgl', test: /three\.module\.js$/ },
            { name: 'three-loaders', test: /three[\\/]examples[\\/]jsm[\\/]loaders[\\/]/ },
            { name: 'three-addons', test: /three[\\/]examples[\\/]jsm[\\/]/ },
          ],
        },
      },
    },
  },
})
