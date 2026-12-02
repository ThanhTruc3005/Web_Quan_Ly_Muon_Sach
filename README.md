# Trạm sách - Web Quản Lý Mượn Sách

Hệ thống quản lý mượn trả sách xây dựng với **Vue.js + Node.js + Express.js + MongoDB**.

## Cấu trúc thư mục

- `backend/`: REST API sử dụng Node.js, Express.js và MongoDB (Mongoose). Tự động đồng bộ dữ liệu sách mẫu từ Open Library API.
- `frontend/`: Giao diện người dùng và trang quản trị thủ thư sử dụng Vue.js 3 & Vue Router.

## Lược đồ CSDL (MongoDB)

1. `NhaXuatBan(MaNXB, TenNXB, DiaChi)`
2. `Sach(MaSach, TenSach, DonGia, SoQuyen, NamXuatBan, MaNXB, TacGia, HinhAnh)`
3. `Docgia(MaDocGia, HoLot, Ten, NgaySinh, Phai, DiaChi, DienThoai)`
4. `TheoDoiMuonSach(MaDocGia, MaSach, NgayMuon, NgayTra, TrangThai)`
5. `NhanVien(MSNV, HoTenNV, Password, Chucvu, Diachi, SoDienThoai)`

## Cách chạy dự án

### 1. Backend
```bash
cd backend
npm install
npm start
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev
```
