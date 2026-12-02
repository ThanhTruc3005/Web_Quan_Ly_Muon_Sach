import mongoose from 'mongoose';

const sachSchema = new mongoose.Schema(
  {
    MaSach: { type: String, required: true, unique: true, trim: true },
    TenSach: { type: String, required: true, trim: true },
    DonGia: { type: Number, required: true, min: 0 },
    SoQuyen: { type: Number, required: true, min: 0, default: 1 },
    NamXuatBan: { type: Number, required: true },
    MaNXB: { type: String, required: true, trim: true },
    TacGia: { type: String, required: true, trim: true },
    ChuDe: { type: String, default: 'Tổng hợp', trim: true },
    HinhAnh: { type: String, default: '' },
    MoTa: { type: String, default: '' }
  },
  { timestamps: true, collection: 'Sach' }
);

export default mongoose.model('Sach', sachSchema);
