import { verifyToken } from '../utils/crypto.js';

export function requireStaffAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload || payload.role !== 'staff') {
    return res.status(401).json({ message: 'Vui lòng đăng nhập tài khoản thủ thư' });
  }
  req.user = payload;
  next();
}
