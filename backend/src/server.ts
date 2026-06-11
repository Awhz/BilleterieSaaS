import dotenv from 'dotenv';
// Load environment variables before importing app
dotenv.config();

import app from './app';

const PORT = process.env.PORT || 5000;

const server = app.listen(Number(PORT), '0.0.0.0', () => {
  console.log(`==========================================`);
  console.log(`🚀 GTS.VISION SaaS POC Server Running`);
  console.log(`📡 Listening on: http://127.0.0.1:${PORT}`);
  console.log(`==========================================`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
  });
});
