import { Router } from 'express';
import NhanVien from '../models/NhanVien.js';
import { requireStaffAuth } from '../middleware/auth.js';
import { hashPassword } from '../utils/crypto.js';

const router = Router();

router.get('/', requireStaffAuth, async (req, res) => {
  try {
    const list = await NhanVien.find({}, '-Password').sort({ MSNV: 1 });
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/', requireStaffAuth, async (req, res) => {
  try {
    const exists = await NhanVien.findOne({ MSNV: req.body.MSNV });
    if (exists) return res.status(409).json({ message: 'MSNV đã tồn tại' });
    const payload = {
      ...req.body,
      Password: hashPassword(req.body.Password || '123456')
    };
    const created = await NhanVien.create(payload);
    const { Password, ...safe } = created.toObject();
    return res.status(201).json(safe);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.put('/:msnv', requireStaffAuth, async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.Password) {
      updateData.Password = hashPassword(updateData.Password);
    } else {
      delete updateData.Password;
    }
    const updated = await NhanVien.findOneAndUpdate(
      { MSNV: req.params.msnv },
      updateData,
      { new: true, runValidators: true, select: '-Password' }
    );
    if (!updated) return res.status(404).json({ message: 'Không tìm thấy nhân viên' });
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.delete('/:msnv', requireStaffAuth, async (req, res) => {
  try {
    const deleted = await NhanVien.findOneAndDelete({ MSNV: req.params.msnv });
    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy nhân viên' });
    return res.json({ message: 'Đã xóa nhân viên' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
