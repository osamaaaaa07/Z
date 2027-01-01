import tailwind from '@tailwindcss/vite';
export default {
  plugins: [tailwind()],
  server: {
    proxy: {
      '/socket.io': { target: 'http://127.0.0.1:5000', ws: true },
      '/api': 'http://127.0.0.1:5000',
      '/uploads': 'http://127.0.0.1:5000'
    }
  }
};
