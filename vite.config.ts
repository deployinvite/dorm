// vite.config.ts
import type { UserConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { defineConfig } from 'vite'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  let build: UserConfig['build']
  let esbuild: UserConfig['esbuild']
  let define: UserConfig['define']
  let server: UserConfig['server']

  if (mode === 'development') {
    // 개발 모드 전용 설정
    build = {
      minify: false,
      rollupOptions: {
        output: {
          manualChunks: undefined,
        },
      },
    }

    esbuild = {
      jsxDev: true,
      keepNames: true,
      minifyIdentifiers: false,
    }

    define = {
      'process.env.NODE_ENV': '"development"',
      '__DEV__': 'true',
    }

    // ✅ 개발 모드에서만 /students 프록시
    // 프론트는 항상 상대경로(/students)로 호출 → 로컬에선 8080으로 프록시
    server = {
      proxy: {
        '/students': {
          target: 'http://localhost:8080',
          changeOrigin: true,
        },
      },
    }
  }

  return {
    plugins: [react()],
    build,
    esbuild,
    define,
    server,
    resolve: {
      alias: {
        '@': '/src',
      },
    },
    optimizeDeps: {
      exclude: ['lucide-react'],
    },
  }
})
