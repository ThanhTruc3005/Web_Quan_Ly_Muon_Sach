import express from 'express';
import authRoutes from './routes/authRoutes.js';
import sachRoutes from './routes/sachRoutes.js';
import nhaXuatBanRoutes from './routes/nhaXuatBanRoutes.js';
import docgiaRoutes from './routes/docgiaRoutes.js';
import nhanVienRoutes from './routes/nhanVienRoutes.js';
import muonSachRoutes from './routes/muonSachRoutes.js';

const app = express();

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use(express.json());

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', app: 'Trạm sách API' });
});

app.use('/api/auth', authRoutes);
app.use('/api/sach', sachRoutes);
app.use('/api/nhaxuatban', nhaXuatBanRoutes);
app.use('/api/docgia', docgiaRoutes);
app.use('/api/nhanvien', nhanVienRoutes);
app.use('/api/muonsach', muonSachRoutes);

export default app;
