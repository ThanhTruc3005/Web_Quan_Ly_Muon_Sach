import app from './app.js';
import { connectDB } from './config/db.js';
import { seedInitialData } from './services/bookApiService.js';

const PORT = process.env.PORT || 3000;

async function startServer() {
  try {
    await connectDB();
    await seedInitialData();
    app.listen(PORT, () => {
      console.log(`Tram sach backend running at http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
