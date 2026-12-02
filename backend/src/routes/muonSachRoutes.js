import { Router } from 'express';
import TheoDoiMuonSach from '../models/TheoDoiMuonSach.js';
import Sach from '../models/Sach.js';
import Docgia from '../models/Docgia.js';
import { requireStaffAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', async (req, res) => {
  try {
    const { maDocGia } = req.query;
    const filter = maDocGia ? { MaDocGia: maDocGia.trim() } : {};
    const list = await TheoDoiMuonSach.find(filter).sort({ createdAt: -1 });
    return res.json(list);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    const { MaDocGia, MaSachList, MaSach, NgayMuon, NgayTra, docGiaInfo } = req.body;
    const bookIds = Array.isArray(MaSachList) ? MaSachList : MaSach ? [MaSach] : [];
    if (!MaDocGia || bookIds.length === 0 || !NgayMuon || !NgayTra) {
      return res.status(400).json({ message: 'Thiếu thông tin phiếu mượn' });
    }

    let reader = await Docgia.findOne({ MaDocGia: MaDocGia.trim() });
    if (!reader && docGiaInfo && docGiaInfo.Ten && docGiaInfo.DienThoai) {
      reader = await Docgia.create({
        MaDocGia: MaDocGia.trim(),
        HoLot: docGiaInfo.HoLot || '',
        Ten: docGiaInfo.Ten,
        NgaySinh: docGiaInfo.NgaySinh || '',
        Phai: docGiaInfo.Phai || 'Nam',
        DiaChi: docGiaInfo.DiaChi || '',
        DienThoai: docGiaInfo.DienThoai
      });
    }
    if (!reader) {
      return res.status(404).json({ message: 'Không tìm thấy mã độc giả' });
    }

    const createdRecords = [];
    const decrementedBooks = [];

    for (const maSach of bookIds) {
      const updatedBook = await Sach.findOneAndUpdate(
        { MaSach: maSach, SoQuyen: { $gt: 0 } },
        { $inc: { SoQuyen: -1 } },
        { new: true }
      );
      if (!updatedBook) {
        for (const rollbackId of decrementedBooks) {
          await Sach.findOneAndUpdate({ MaSach: rollbackId }, { $inc: { SoQuyen: 1 } });
        }
        return res.status(400).json({ message: `Sách ${maSach} hiện đã hết trong kho` });
      }
      decrementedBooks.push(maSach);

      const record = await TheoDoiMuonSach.create({
        MaDocGia: reader.MaDocGia,
        MaSach: maSach,
        NgayMuon,
        NgayTra,
        TrangThai: 'Đang mượn'
      });
      createdRecords.push(record);
    }

    return res.status(201).json({
      message: `Đã tạo ${createdRecords.length} phiếu mượn sách`,
      records: createdRecords
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.put('/:id/tra', requireStaffAuth, async (req, res) => {
  try {
    const record = await TheoDoiMuonSach.findById(req.params.id);
    if (!record) return res.status(404).json({ message: 'Không tìm thấy phiếu mượn' });
    if (record.TrangThai === 'Đã trả') {
      return res.status(400).json({ message: 'Phiếu này đã được trả trước đó' });
    }

    record.TrangThai = 'Đã trả';
    record.NgayTra = new Date().toISOString().split('T')[0];
    await record.save();

    await Sach.findOneAndUpdate({ MaSach: record.MaSach }, { $inc: { SoQuyen: 1 } });
    return res.json(record);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', requireStaffAuth, async (req, res) => {
  try {
    const deleted = await TheoDoiMuonSach.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'Không tìm thấy phiếu mượn' });
    return res.json({ message: 'Đã xóa bản ghi mượn sách' });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

export default router;
