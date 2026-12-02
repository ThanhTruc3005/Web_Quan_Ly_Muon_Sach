import mongoose from 'mongoose';

const nhanVienSchema = new mongoose.Schema(
  {
    MSNV: { type: String, required: true, unique: true, trim: true },
    HoTenNV: { type: String, required: true, trim: true },
    Password: { type: String, required: true },
    Chucvu: { type: String, default: 'Thủ thư', trim: true },
    Diachi: { type: String, default: '', trim: true },
    SoDienThoai: { type: String, default: '', trim: true }
  },
  { timestamps: true, collection: 'NhanVien' }
);

export default mongoose.model('NhanVien', nhanVienSchema);
