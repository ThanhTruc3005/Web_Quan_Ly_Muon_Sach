import mongoose from 'mongoose';

const docgiaSchema = new mongoose.Schema(
  {
    MaDocGia: { type: String, required: true, unique: true, trim: true },
    HoLot: { type: String, required: true, trim: true },
    Ten: { type: String, required: true, trim: true },
    NgaySinh: { type: String, default: '' },
    Phai: { type: String, enum: ['Nam', 'Nữ', 'Khác'], default: 'Nam' },
    DiaChi: { type: String, default: '', trim: true },
    DienThoai: { type: String, required: true, trim: true },
    Password: { type: String, default: '' },
    BiKhoa: { type: Boolean, default: false },
    LyDoKhoa: { type: String, default: '' }
  },
  { timestamps: true, collection: 'Docgia' }
);

export default mongoose.model('Docgia', docgiaSchema);
