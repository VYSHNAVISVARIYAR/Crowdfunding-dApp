import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [
    react({
      // Enable Fast Refresh
      fastRefresh: true,
    })
  ],
  server: {
    port: 3000,
    open: true,
    // Enable CORS for development
    cors: true,
    // Enable HMR
    hmr: {
      overlay: true,
    },
  },
  // Resolve imports
  resolve: {
    alias: {
      // Add path aliases if needed
      '@': path.resolve(__dirname, './src'),
    },
    // Auto-resolve these extensions when importing
    extensions: ['.js', '.jsx', '.json'],
  },
  // Optimize dependencies
  optimizeDeps: {
    include: ['react', 'react-dom', 'ethers'],
    esbuildOptions: {
      // Enable JSX in .js files
      loader: {
        '.js': 'jsx',
      },
    },
  },
  // Build configuration
  build: {
    // Enable source maps for better debugging
    sourcemap: true,
    // Configure chunk size warnings
    chunkSizeWarningLimit: 1000,
  },
});
