import { Router } from 'express';
import NhanVien from '../models/NhanVien.js';
import Docgia from '../models/Docgia.js';
import { verifyPassword, signToken } from '../utils/crypto.js';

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
    const { MaDocGia, DienThoai } = req.body;
    if (!MaDocGia || !DienThoai) {
      return res.status(400).json({ message: 'Vui lòng nhập mã độc giả và số điện thoại' });
    }
    const reader = await Docgia.findOne({
      MaDocGia: MaDocGia.trim(),
      DienThoai: DienThoai.trim()
    });
    if (!reader) {
      return res.status(401).json({ message: 'Không tìm thấy độc giả hoặc số điện thoại không khớp' });
    }
    return res.json({ docGia: reader });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/docgia/register', async (req, res) => {
  try {
    const { HoLot, Ten, NgaySinh, Phai, DiaChi, DienThoai } = req.body;
    if (!Ten || !DienThoai) {
      return res.status(400).json({ message: 'Vui lòng nhập tên và số điện thoại' });
    }
    let nextIndex = (await Docgia.countDocuments()) + 1;
    let maDocGia = `DG${String(nextIndex).padStart(3, '0')}`;
    while (await Docgia.exists({ MaDocGia: maDocGia })) {
      nextIndex += 1;
      maDocGia = `DG${String(nextIndex).padStart(3, '0')}`;
    }
    const created = await Docgia.create({
      MaDocGia: maDocGia,
      HoLot: HoLot || '',
      Ten,
      NgaySinh: NgaySinh || '',
      Phai: Phai || 'Nam',
      DiaChi: DiaChi || '',
      DienThoai
    });
    return res.status(201).json({ docGia: created });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
