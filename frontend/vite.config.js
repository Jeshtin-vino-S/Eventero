import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const envDir = path.resolve(__dirname, '../backend');
  const env = loadEnv(mode, envDir, '');

  const backendUrl = env.BACKEND_URL || process.env.BACKEND_URL;
  const frontendPort = env.FRONTEND_PORT || process.env.FRONTEND_PORT;
  const viteApiUrl = env.VITE_API_URL || process.env.VITE_API_URL;

  if (!viteApiUrl) {
    throw new Error('VITE_API_URL is not defined in backend/.env');
  }

  return {
    envDir,
    plugins: [react()],
    define: {
      'import.meta.env.VITE_API_URL': JSON.stringify(viteApiUrl),
    },
    ...(mode === 'development' && {
      server: {
        port: Number(frontendPort),
        proxy: {
          '/api': {
            target: backendUrl,
            changeOrigin: true,
          },
          '/socket.io': {
            target: backendUrl,
            ws: true,
            changeOrigin: true,
          },
        },
      },
    }),
  };
});
