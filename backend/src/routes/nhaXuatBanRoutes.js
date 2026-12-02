import { Router } from 'express';
import NhaXuatBan from '../models/NhaXuatBan.js';
import { requireStaffAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const list = await NhaXuatBan.find({}).sort({ MaNXB: 1 });
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/', requireStaffAuth, async (req, res) => {
  try {
    const exists = await NhaXuatBan.findOne({ MaNXB: req.body.MaNXB });
    if (exists) return res.status(409).json({ message: 'Mã NXB đã tồn tại' });
    const created = await NhaXuatBan.create(req.body);
    return res.status(201).json(created);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.put('/:maNXB', requireStaffAuth, async (req, res) => {
  try {
    const updated = await NhaXuatBan.findOneAndUpdate(
      { MaNXB: req.params.maNXB },
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: 'Không tìm thấy nhà xuất bản' });
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.delete('/:maNXB', requireStaffAuth, async (req, res) => {
  try {
    const deleted = await NhaXuatBan.findOneAndDelete({ MaNXB: req.params.maNXB });
    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy nhà xuất bản' });
    return res.json({ message: 'Đã xóa nhà xuất bản' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
