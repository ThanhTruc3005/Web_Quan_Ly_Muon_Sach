import { Router } from 'express';
import NhanVien from '../models/NhanVien.js';
import Docgia from '../models/Docgia.js';
import { hashPassword, verifyPassword, signToken, verifyToken } from '../utils/crypto.js';

const router = Router();

router.post('/nhanvien/login', async (req, res) => {
  try {
    const { MSNV, Password } = req.body;
    if (!MSNV || !Password) {
      return res.status(400).json({ message: 'Vui lòng nhập MSNV và mật khẩu' });
    }
    const staff = await NhanVien.findOne({ MSNV: MSNV.trim() });
    if (!staff || !verifyPassword(Password, staff.Password)) {
      return res.status(401).json({ message: 'Sai mã nhân viên hoặc mật khẩu' });
    }
    const token = signToken({ role: 'staff', MSNV: staff.MSNV, HoTenNV: staff.HoTenNV });
    return res.json({
      token,
      nhanVien: {
        MSNV: staff.MSNV,
        HoTenNV: staff.HoTenNV,
        Chucvu: staff.Chucvu,
        Diachi: staff.Diachi,
        SoDienThoai: staff.SoDienThoai
      }
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/docgia/login', async (req, res) => {
  try {
    const { identifier, MaDocGia, DienThoai, Password } = req.body;
    const key = (identifier || MaDocGia || DienThoai || '').trim();
    if (!key || !Password) {
      return res.status(400).json({ message: 'Vui lòng nhập mã độc giả / số điện thoại và mật khẩu' });
    }
    const reader = await Docgia.findOne({
      $or: [{ MaDocGia: key }, { DienThoai: key }]
    });
    if (!reader || !verifyPassword(Password, reader.Password)) {
      return res.status(401).json({ message: 'Sai thông tin đăng nhập hoặc mật khẩu' });
    }
    const token = signToken({ role: 'reader', MaDocGia: reader.MaDocGia });
    const { Password: _, ...safeReader } = reader.toObject();
    return res.json({ token, docGia: safeReader });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/docgia/register', async (req, res) => {
  try {
    const { HoLot, Ten, NgaySinh, Phai, DiaChi, DienThoai, Password } = req.body;
    if (!HoLot || !Ten || !DienThoai || !Password) {
      return res.status(400).json({ message: 'Vui lòng nhập đầy đủ họ tên, số điện thoại và mật khẩu' });
    }
    const phoneExists = await Docgia.exists({ DienThoai: DienThoai.trim() });
    if (phoneExists) {
      return res.status(409).json({ message: 'Số điện thoại này đã được đăng ký' });
    }

    let nextIndex = (await Docgia.countDocuments()) + 1;
    let maDocGia = `DG${String(nextIndex).padStart(3, '0')}`;
    while (await Docgia.exists({ MaDocGia: maDocGia })) {
      nextIndex += 1;
      maDocGia = `DG${String(nextIndex).padStart(3, '0')}`;
    }

    const created = await Docgia.create({
      MaDocGia: maDocGia,
      HoLot: HoLot.trim(),
      Ten: Ten.trim(),
      NgaySinh: NgaySinh || '',
      Phai: Phai || 'Nam',
      DiaChi: DiaChi || '',
      DienThoai: DienThoai.trim(),
      Password: hashPassword(Password)
    });

    const token = signToken({ role: 'reader', MaDocGia: created.MaDocGia });
    const { Password: _, ...safeReader } = created.toObject();
    return res.status(201).json({ token, docGia: safeReader });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/me', async (req, res) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const payload = verifyToken(token);
  if (!payload) return res.status(401).json({ message: 'Chưa đăng nhập' });

  if (payload.role === 'staff') {
    const staff = await NhanVien.findOne({ MSNV: payload.MSNV }, '-Password');
    return res.json({ role: 'staff', user: staff });
  }
  const reader = await Docgia.findOne({ MaDocGia: payload.MaDocGia }, '-Password');
  return res.json({ role: 'reader', user: reader });
});

export default router;
