import mongoose from 'mongoose';

const theoDoiMuonSachSchema = new mongoose.Schema(
  {
    MaDocGia: { type: String, required: true, trim: true },
    MaSach: { type: String, required: true, trim: true },
    NgayMuon: { type: String, required: true },
    NgayTra: { type: String, required: true },
    TrangThai: { type: String, enum: ['Đang mượn', 'Đã trả'], default: 'Đang mượn' },
    CanhBaoQuaHan: { type: Boolean, default: false },
    NoiDungCanhBao: { type: String, default: '' },
    NgayGuiCanhBao: { type: String, default: '' },
    TienPhat: { type: Number, default: 0 }
  },
  { timestamps: true, collection: 'TheoDoiMuonSach' }
);

export default mongoose.model('TheoDoiMuonSach', theoDoiMuonSachSchema);
