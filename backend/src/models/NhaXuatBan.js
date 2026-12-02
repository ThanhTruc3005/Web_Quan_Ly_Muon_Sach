import mongoose from 'mongoose';

const nhaXuatBanSchema = new mongoose.Schema(
  {
    MaNXB: { type: String, required: true, unique: true, trim: true },
    TenNXB: { type: String, required: true, trim: true },
    DiaChi: { type: String, default: '', trim: true }
  },
  { timestamps: true, collection: 'NhaXuatBan' }
);

export default mongoose.model('NhaXuatBan', nhaXuatBanSchema);
