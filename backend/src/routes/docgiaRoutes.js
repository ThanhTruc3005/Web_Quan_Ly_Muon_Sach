import { Router } from 'express';
import Docgia from '../models/Docgia.js';
import { requireStaffAuth } from '../middleware/auth.js';
import { hashPassword } from '../utils/crypto.js';

const router = Router();

router.get('/', requireStaffAuth, async (req, res) => {
  try {
    const list = await Docgia.find({}, '-Password').sort({ MaDocGia: 1 });
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/', requireStaffAuth, async (req, res) => {
  try {
    const exists = await Docgia.findOne({ MaDocGia: req.body.MaDocGia });
    if (exists) return res.status(409).json({ message: 'Mã độc giả đã tồn tại' });
    const payload = {
      ...req.body,
      Password: hashPassword(req.body.Password || '123456')
    };
    const created = await Docgia.create(payload);
    const { Password, ...safe } = created.toObject();
    return res.status(201).json(safe);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.put('/:maDocGia/khoa', requireStaffAuth, async (req, res) => {
  try {
    const { BiKhoa, LyDoKhoa } = req.body;
    const reader = await Docgia.findOne({ MaDocGia: req.params.maDocGia });
    if (!reader) return res.status(404).json({ message: 'Không tìm thấy độc giả' });

    const nextLock = typeof BiKhoa === 'boolean' ? BiKhoa : !reader.BiKhoa;
    reader.BiKhoa = nextLock;
    reader.LyDoKhoa = nextLock ? (LyDoKhoa || 'Bị khóa bởi quản trị viên') : '';
    await reader.save();

    const { Password, ...safe } = reader.toObject();
    return res.json(safe);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.put('/:maDocGia', requireStaffAuth, async (req, res) => {
  try {
    const updateData = { ...req.body };
    if (updateData.Password) {
      updateData.Password = hashPassword(updateData.Password);
    } else {
      delete updateData.Password;
    }
    const updated = await Docgia.findOneAndUpdate(
      { MaDocGia: req.params.maDocGia },
      updateData,
      { new: true, runValidators: true, select: '-Password' }
    );
    if (!updated) return res.status(404).json({ message: 'Không tìm thấy độc giả' });
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.delete('/:maDocGia', requireStaffAuth, async (req, res) => {
  try {
    const deleted = await Docgia.findOneAndDelete({ MaDocGia: req.params.maDocGia });
    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy độc giả' });
    return res.json({ message: 'Đã xóa độc giả' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
