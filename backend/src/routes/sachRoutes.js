import { Router } from 'express';
import Sach from '../models/Sach.js';
import { requireStaffAuth } from '../middleware/auth.js';
import { syncBooksFromExternalApi } from '../services/bookApiService.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { q, maNXB, chuDe, available } = req.query;
    const filter = {};
    if (maNXB) filter.MaNXB = maNXB;
    if (chuDe) filter.ChuDe = chuDe;
    if (available === 'true') filter.SoQuyen = { $gt: 0 };
    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [{ TenSach: regex }, { TacGia: regex }, { MaSach: regex }, { ChuDe: regex }];
    }
    const list = await Sach.find(filter).sort({ createdAt: -1 });
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.get('/:maSach', async (req, res) => {
  try {
    const book = await Sach.findOne({ MaSach: req.params.maSach });
    if (!book) return res.status(404).json({ message: 'Không tìm thấy sách' });
    return res.json(book);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/sync', requireStaffAuth, async (req, res) => {
  try {
    const query = req.body?.query || '';
    const inserted = await syncBooksFromExternalApi(query);
    return res.json({
      message: `Đã đồng bộ thêm ${inserted.length} đầu sách từ Open Library API`,
      count: inserted.length,
      books: inserted
    });
  } catch (err) {
    return res.status(502).json({ message: `Không thể gọi API sách ngoài: ${err.message}` });
  }
});

router.post('/', requireStaffAuth, async (req, res) => {
  try {
    const exists = await Sach.findOne({ MaSach: req.body.MaSach });
    if (exists) return res.status(409).json({ message: 'Mã sách đã tồn tại' });
    const created = await Sach.create(req.body);
    return res.status(201).json(created);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.put('/:maSach', requireStaffAuth, async (req, res) => {
  try {
    const updated = await Sach.findOneAndUpdate(
      { MaSach: req.params.maSach },
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) return res.status(404).json({ message: 'Không tìm thấy sách' });
    return res.json(updated);
  } catch (err) {
    return res.status(400).json({ message: err.message });
  }
});

router.delete('/:maSach', requireStaffAuth, async (req, res) => {
  try {
    const deleted = await Sach.findOneAndDelete({ MaSach: req.params.maSach });
    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy sách' });
    return res.json({ message: 'Đã xóa sách', MaSach: req.params.maSach });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
