import { Router } from 'express';
import Docgia from '../models/Docgia.js';
import { requireStaffAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireStaffAuth, async (req, res) => {
  try {
    const list = await Docgia.find({}).sort({ MaDocGia: 1 });
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/', requireStaffAuth, async (req, res) => {
  try {
    const exists = await Docgia.findOne({ MaDocGia: req.body.MaDocGia });
    if (exists) return res.status(409).json({ message: 'Mã độc giả đã tồn tại' });
    const created = await Docgia.create(req.body);
    return res.status(201).json(created);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.put('/:maDocGia', requireStaffAuth, async (req, res) => {
  try {
    const updated = await Docgia.findOneAndUpdate(
      { MaDocGia: req.params.maDocGia },
      req.body,
      { new: true, runValidators: true }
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
