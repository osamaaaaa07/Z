import tailwind from '@tailwindcss/vite';
export default {
  plugins: [tailwind()],
  server: {
    proxy: {
      '/api': 'http://localhost:3000',
      '/uploads': 'http://localhost:3000'
    }
  }
};