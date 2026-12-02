import Sach from '../models/Sach.js';
import NhaXuatBan from '../models/NhaXuatBan.js';
import Docgia from '../models/Docgia.js';
import NhanVien from '../models/NhanVien.js';
import TheoDoiMuonSach from '../models/TheoDoiMuonSach.js';
import { hashPassword } from '../utils/crypto.js';

const OPEN_LIBRARY_URL =
  'https://openlibrary.org/search.json?q=subject:business+OR+subject:programming&limit=20&fields=key,title,author_name,first_publish_year,publisher,cover_i,subject';

function normalizePublisherName(rawPublishers) {
  if (!Array.isArray(rawPublishers) || rawPublishers.length === 0) return 'NXB Tri Thức Mở';
  const candidate = rawPublishers[0].trim();
  return candidate.length > 40 ? candidate.slice(0, 40) : candidate;
}

export function classifyBookCategory(text) {
  const s = (text || '').toLowerCase();
  if (/(programming|computer|python|lisp|software|javascript|code|data|graphics|visualization|web)/.test(s)) {
    return 'Công nghệ & Lập trình';
  }
  if (/(habit|procrastinat|mental work|distraction|motivation|self-help|self-realization|personal growth|communication skills|atomic)/.test(s)) {
    return 'Kỹ năng & Phát triển';
  }
  if (/(business|entrepreneur|marketing|negotiat|finance|money|wealth|management|leadership|offers|rework|zero to one|start with why)/.test(s)) {
    return 'Kinh doanh & Khởi nghiệp';
  }
  return 'Tổng hợp';
}

export async function syncBooksFromExternalApi(query = '') {
  const targetUrl = query
    ? `https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=16&fields=key,title,author_name,first_publish_year,publisher,cover_i,subject`
    : OPEN_LIBRARY_URL;

  const response = await fetch(targetUrl, { signal: AbortSignal.timeout(15000) });
  if (!response.ok) {
    throw new Error(`External API error: ${response.status}`);
  }
  const data = await response.json();
  const docs = Array.isArray(data.docs) ? data.docs : [];

  const existingPublishers = await NhaXuatBan.find({});
  const publisherMap = new Map(existingPublishers.map((p) => [p.TenNXB.toLowerCase(), p.MaNXB]));
  let nextNxbIndex = existingPublishers.length + 1;

  const existingBooks = await Sach.find({});
  const existingTitles = new Set(existingBooks.map((b) => b.TenSach.toLowerCase()));
  let nextBookIndex = existingBooks.length + 1;

  const insertedBooks = [];

  for (const item of docs) {
    if (!item.title) continue;
    const cleanTitle = item.title.trim();
    if (existingTitles.has(cleanTitle.toLowerCase())) continue;

    const pubName = normalizePublisherName(item.publisher);
    let maNXB = publisherMap.get(pubName.toLowerCase());

    if (!maNXB) {
      maNXB = `NXB${String(nextNxbIndex).padStart(2, '0')}`;
      while (await NhaXuatBan.exists({ MaNXB: maNXB })) {
        nextNxbIndex += 1;
        maNXB = `NXB${String(nextNxbIndex).padStart(2, '0')}`;
      }
      await NhaXuatBan.create({
        MaNXB: maNXB,
        TenNXB: pubName,
        DiaChi: 'Quốc tế / Đối tác xuất bản'
      });
      publisherMap.set(pubName.toLowerCase(), maNXB);
      nextNxbIndex += 1;
    }

    let maSach = `S${String(nextBookIndex).padStart(3, '0')}`;
    while (await Sach.exists({ MaSach: maSach })) {
      nextBookIndex += 1;
      maSach = `S${String(nextBookIndex).padStart(3, '0')}`;
    }

    const coverUrl = item.cover_i
      ? `https://covers.openlibrary.org/b/id/${item.cover_i}-M.jpg`
      : '';

    const author = Array.isArray(item.author_name) && item.author_name.length > 0
      ? item.author_name.slice(0, 2).join(', ')
      : 'Nhiều tác giả';

    const subjects = Array.isArray(item.subject) ? item.subject.slice(0, 3).join(', ') : 'Sách tổng hợp';
    const chuDe = classifyBookCategory(`${cleanTitle} ${subjects}`);
    const year = Number(item.first_publish_year) || 2020;
    const price = 80000 + ((nextBookIndex * 17) % 15) * 10000;
    const stock = 3 + (nextBookIndex % 8);

    const created = await Sach.create({
      MaSach: maSach,
      TenSach: cleanTitle,
      DonGia: price,
      SoQuyen: stock,
      NamXuatBan: year,
      MaNXB: maNXB,
      TacGia: author,
      ChuDe: chuDe,
      HinhAnh: coverUrl,
      MoTa: `Chủ đề: ${subjects}. Dữ liệu được đồng bộ từ Open Library API.`
    });

    existingTitles.add(cleanTitle.toLowerCase());
    insertedBooks.push(created);
    nextBookIndex += 1;

    if (insertedBooks.length >= 15) break;
  }

  return insertedBooks;
}

export async function seedInitialData() {
  const staffCount = await NhanVien.countDocuments();
  if (staffCount === 0) {
    await NhanVien.create({
      MSNV: 'NV001',
      HoTenNV: 'Quản trị viên',
      Password: hashPassword('123456'),
      Chucvu: 'Admin',
      Diachi: 'Ninh Kiều, Cần Thơ',
      SoDienThoai: '0907123456'
    });
  }

  const readerCount = await Docgia.countDocuments();
  if (readerCount === 0) {
    await Docgia.create([
      {
        MaDocGia: 'DG001',
        HoLot: 'Nguyễn Văn',
        Ten: 'An',
        NgaySinh: '2003-05-15',
        Phai: 'Nam',
        DiaChi: 'Xuân Khánh, Ninh Kiều, Cần Thơ',
        DienThoai: '0918123456',
        Password: hashPassword('123456')
      },
      {
        MaDocGia: 'DG002',
        HoLot: 'Trần Thị',
        Ten: 'Bình',
        NgaySinh: '2002-11-20',
        Phai: 'Nữ',
        DiaChi: 'An Khánh, Ninh Kiều, Cần Thơ',
        DienThoai: '0987654321',
        Password: hashPassword('123456')
      },
      {
        MaDocGia: 'DG003',
        HoLot: 'Lê Hoàng',
        Ten: 'Châu',
        NgaySinh: '2004-02-10',
        Phai: 'Nam',
        DiaChi: 'Hưng Lợi, Ninh Kiều, Cần Thơ',
        DienThoai: '0933221100',
        Password: hashPassword('123456')
      }
    ]);
  }

  const bookCount = await Sach.countDocuments();
  if (bookCount === 0) {
    try {
      const synced = await syncBooksFromExternalApi();
      console.log(`Synced ${synced.length} books from Open Library API`);
    } catch (err) {
      console.error('Could not sync from Open Library on startup:', err.message);
    }
  } else {
    const booksWithoutCategory = await Sach.find({ $or: [{ ChuDe: { $exists: false } }, { ChuDe: '' }] });
    for (const b of booksWithoutCategory) {
      b.ChuDe = classifyBookCategory(`${b.TenSach} ${b.MoTa}`);
      await b.save();
    }
  }

  const borrowCount = await TheoDoiMuonSach.countDocuments();
  if (borrowCount === 0) {
    const firstBook = await Sach.findOne({});
    if (firstBook) {
      const today = new Date().toISOString().split('T')[0];
      const returnDate = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      await TheoDoiMuonSach.create({
        MaDocGia: 'DG001',
        MaSach: firstBook.MaSach,
        NgayMuon: today,
        NgayTra: returnDate,
        TrangThai: 'Đang mượn'
      });
    }
  }
}
