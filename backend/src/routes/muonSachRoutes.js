import { Router } from 'express';
import TheoDoiMuonSach from '../models/TheoDoiMuonSach.js';
import Sach from '../models/Sach.js';
import Docgia from '../models/Docgia.js';
import { requireStaffAuth } from '../middleware/auth.js';

const router = Router();
const FINE_PER_DAY = 10000;
const MAX_ACTIVE_BOOKS = 5;

function toLocalYMD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysYMD(ymd, days) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return toLocalYMD(dt);
}

export function diffDaysYMD(fromYMD, toYMD) {
  if (!fromYMD || !toYMD) return 0;
  const [y1, m1, d1] = fromYMD.split('-').map(Number);
  const [y2, m2, d2] = toYMD.split('-').map(Number);
  const t1 = new Date(y1, m1 - 1, d1).getTime();
  const t2 = new Date(y2, m2 - 1, d2).getTime();
  return Math.floor((t2 - t1) / 86400000);
}

function buildWarningText(bookTitle, maSach, ngayTra, overdueDays) {
  if (overdueDays <= 2) {
    return `Cảnh báo: Sách "${bookTitle}" (${maSach}) đã quá hạn trả ${overdueDays} ngày (hạn: ${ngayTra}). Vui lòng hoàn trả sách sớm!`;
  }
  if (overdueDays < 7) {
    return `Cảnh báo: Sách "${bookTitle}" (${maSach}) đã quá hạn trả ${overdueDays} ngày (hạn: ${ngayTra}). Từ ngày quá hạn thứ 7 sẽ bị khóa tài khoản và phạt 10.000đ/ngày/sách!`;
  }
  const fineDays = overdueDays - 6;
  const fine = fineDays * FINE_PER_DAY;
  return `Tài khoản bị khóa: Sách "${bookTitle}" (${maSach}) quá hạn ${overdueDays} ngày (hạn: ${ngayTra}). Tính phạt ${fineDays} ngày: ${fine.toLocaleString('vi-VN')}đ.`;
}

function computeFine(overdueDays) {
  return overdueDays >= 7 ? (overdueDays - 6) * FINE_PER_DAY : 0;
}

export async function syncOverdueWarnings() {
  const today = toLocalYMD(new Date());
  const activeBorrows = await TheoDoiMuonSach.find({
    TrangThai: 'Đang mượn',
    NgayTra: { $lt: today }
  });

  if (activeBorrows.length === 0) return [];

  const books = await Sach.find({});
  const bookMap = new Map(books.map((b) => [b.MaSach, b.TenSach]));
  const updatedList = [];
  const lockMap = new Map();

  for (const rec of activeBorrows) {
    const overdueDays = diffDaysYMD(rec.NgayTra, today);
    if (overdueDays >= 1) {
      const bookTitle = bookMap.get(rec.MaSach) || rec.MaSach;
      const msg = buildWarningText(bookTitle, rec.MaSach, rec.NgayTra, overdueDays);
      const fine = computeFine(overdueDays);

      if (!rec.CanhBaoQuaHan || rec.NoiDungCanhBao !== msg || rec.TienPhat !== fine) {
        rec.CanhBaoQuaHan = true;
        rec.NoiDungCanhBao = msg;
        rec.NgayGuiCanhBao = today;
        rec.TienPhat = fine;
        await rec.save();
        updatedList.push(rec);
      }

      if (overdueDays >= 7) {
        const prev = lockMap.get(rec.MaDocGia) || 0;
        if (overdueDays > prev) {
          lockMap.set(rec.MaDocGia, overdueDays);
        }
      }
    }
  }

  for (const [maDocGia, maxDays] of lockMap.entries()) {
    await Docgia.findOneAndUpdate(
      { MaDocGia: maDocGia },
      {
        BiKhoa: true,
        LyDoKhoa: `Tự động khóa do quá hạn trả sách ${maxDays} ngày`
      }
    );
  }

  return updatedList;
}

router.get('/', async (req, res) => {
  try {
    await syncOverdueWarnings();
    const { maDocGia } = req.query;
    const filter = maDocGia ? { MaDocGia: maDocGia.trim() } : {};
    const list = await TheoDoiMuonSach.find(filter).sort({ createdAt: -1 });
    const today = toLocalYMD(new Date());
    const enriched = list.map((item) => {
      const obj = item.toObject();
      const days = obj.TrangThai === 'Đang mượn' ? Math.max(0, diffDaysYMD(obj.NgayTra, today)) : 0;
      obj.SoNgayQuaHan = days;
      obj.TienPhat = obj.TrangThai === 'Đang mượn' ? computeFine(days) : obj.TienPhat || 0;
      return obj;
    });
    return res.json(enriched);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/canh-bao-qua-han', requireStaffAuth, async (req, res) => {
  try {
    const today = toLocalYMD(new Date());
    const activeBorrows = await TheoDoiMuonSach.find({
      TrangThai: 'Đang mượn',
      NgayTra: { $lt: today }
    });
    const books = await Sach.find({});
    const bookMap = new Map(books.map((b) => [b.MaSach, b.TenSach]));

    let count = 0;
    for (const rec of activeBorrows) {
      const overdueDays = diffDaysYMD(rec.NgayTra, today);
      if (overdueDays >= 1) {
        const bookTitle = bookMap.get(rec.MaSach) || rec.MaSach;
        rec.CanhBaoQuaHan = true;
        rec.NoiDungCanhBao = buildWarningText(bookTitle, rec.MaSach, rec.NgayTra, overdueDays);
        rec.NgayGuiCanhBao = today;
        rec.TienPhat = computeFine(overdueDays);
        await rec.save();
        if (overdueDays >= 7) {
          await Docgia.findOneAndUpdate(
            { MaDocGia: rec.MaDocGia },
            {
              BiKhoa: true,
              LyDoKhoa: `Tự động khóa do quá hạn trả sách ${overdueDays} ngày`
            }
          );
        }
        count += 1;
      }
    }

    return res.json({
      message: count > 0
        ? `Đã gửi cảnh báo quá hạn cho ${count} phiếu mượn`
        : 'Không có phiếu mượn nào quá hạn',
      count
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/:id/canh-bao', requireStaffAuth, async (req, res) => {
  try {
    const rec = await TheoDoiMuonSach.findById(req.params.id);
    if (!rec) return res.status(404).json({ message: 'Không tìm thấy phiếu mượn' });
    if (rec.TrangThai === 'Đã trả') {
      return res.status(400).json({ message: 'Phiếu mượn này đã được trả' });
    }
    const today = toLocalYMD(new Date());
    const overdueDays = diffDaysYMD(rec.NgayTra, today);
    if (overdueDays < 1) {
      return res.status(400).json({ message: 'Phiếu mượn này chưa quá hạn trả' });
    }
    const book = await Sach.findOne({ MaSach: rec.MaSach });
    const bookTitle = book ? book.TenSach : rec.MaSach;
    rec.CanhBaoQuaHan = true;
    rec.NoiDungCanhBao = buildWarningText(bookTitle, rec.MaSach, rec.NgayTra, overdueDays);
    rec.NgayGuiCanhBao = today;
    rec.TienPhat = computeFine(overdueDays);
    await rec.save();
    return res.json(rec);
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
});

router.post('/', async (req, res) => {
  try {
    await syncOverdueWarnings();
    const { MaDocGia, MaSachList, MaSach, NgayMuon, NgayTra, docGiaInfo } = req.body;
    const bookIds = Array.isArray(MaSachList) ? MaSachList : MaSach ? [MaSach] : [];
    if (!MaDocGia || bookIds.length === 0 || !NgayMuon) {
      return res.status(400).json({ message: 'Thiếu thông tin phiếu mượn' });
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(NgayMuon)) {
      return res.status(400).json({ message: 'Định dạng ngày mượn không hợp lệ' });
    }
    const today = toLocalYMD(new Date());
    const maxNgayMuon = addDaysYMD(today, 7);
    if (NgayMuon < today || NgayMuon > maxNgayMuon) {
      return res.status(400).json({
        message: 'Ngày mượn không được nhỏ hơn hôm nay và không vượt quá 7 ngày kể từ hôm nay'
      });
    }
    const finalNgayTra = NgayTra || addDaysYMD(NgayMuon, 14);
    const maxNgayTra = addDaysYMD(NgayMuon, 14);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(finalNgayTra) || finalNgayTra < NgayMuon || finalNgayTra > maxNgayTra) {
      return res.status(400).json({
        message: 'Ngày trả phải từ ngày mượn đến tối đa 14 ngày tính từ ngày mượn'
      });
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
    if (reader.BiKhoa) {
      return res.status(403).json({
        message: `Tài khoản ${reader.MaDocGia} đã bị khóa (${reader.LyDoKhoa || 'Liên hệ quản trị viên'})`
      });
    }

    const activeBorrows = await TheoDoiMuonSach.find({
      MaDocGia: reader.MaDocGia,
      TrangThai: 'Đang mượn'
    });

    const hasOverdue = activeBorrows.some((rec) => diffDaysYMD(rec.NgayTra, today) >= 1);
    if (hasOverdue) {
      return res.status(403).json({
        message: 'Độc giả đang có sách quá hạn trả, không được tiếp tục mượn sách mới'
      });
    }

    if (activeBorrows.length + bookIds.length > MAX_ACTIVE_BOOKS) {
      return res.status(400).json({
        message: `Mỗi độc giả chỉ được mượn tối đa ${MAX_ACTIVE_BOOKS} quyển sách (hiện đang mượn ${activeBorrows.length} quyển)`
      });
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
        NgayTra: finalNgayTra,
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

    const today = toLocalYMD(new Date());
    const overdueDays = diffDaysYMD(record.NgayTra, today);
    record.TienPhat = computeFine(overdueDays);
    record.TrangThai = 'Đã trả';
    record.NgayTra = today;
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
