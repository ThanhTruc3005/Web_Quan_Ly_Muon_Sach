<template>
  <div class="page-shell">
    <div v-if="toast.message" class="toast" :class="toast.type">
      {{ toast.message }}
    </div>

    <header class="header">
      <div class="container header-inner">
        <div class="brand">
          <div class="brand-mark" style="background: var(--text)">TS</div>
          <div>
            <div class="brand-title">Trạm sách - Quản Lý</div>
            <div class="brand-sub">
              {{ staff ? `${staff.HoTenNV} (${staff.MSNV}) · ${staff.Chucvu}` : 'Cổng Quản Trị Admin' }}
            </div>
          </div>
        </div>

        <div class="actions">
          <router-link to="/" class="btn btn-outline btn-sm">
            Về trang độc giả
          </router-link>
          <button v-if="staff" class="btn btn-danger-outline btn-sm" @click="logout">
            Đăng xuất
          </button>
        </div>
      </div>

      <div v-if="staff" class="tabs-bar">
        <div class="container tabs-list">
          <button
            class="pill"
            :class="{ active: activeTab === 'books' }"
            @click="activeTab = 'books'"
          >
            1. Kho sách ({{ books.length }})
          </button>
          <button
            class="pill"
            :class="{ active: activeTab === 'borrow' }"
            @click="activeTab = 'borrow'"
          >
            2. Mượn - Trả ({{ pendingCount }} đang mượn)
          </button>
          <button
            class="pill"
            :class="{ active: activeTab === 'readers' }"
            @click="activeTab = 'readers'"
          >
            3. Độc giả ({{ readers.length }})
          </button>
          <button
            class="pill"
            :class="{ active: activeTab === 'publishers' }"
            @click="activeTab = 'publishers'"
          >
            4. Nhà xuất bản ({{ publishers.length }})
          </button>
          <button
            class="pill"
            :class="{ active: activeTab === 'staff' }"
            @click="activeTab = 'staff'"
          >
            5. Nhân viên ({{ staffs.length }})
          </button>
        </div>
      </div>
    </header>

    <main class="main-content">
      <div class="container">
        <div v-if="!staff" class="login-box">
          <h2 style="font-size: 18px; margin-bottom: 6px">Đăng nhập Admin</h2>
          <p style="font-size: 13px; color: var(--muted); margin-bottom: 16px">
            Tài khoản Admin: <strong class="mono">NV001</strong> / <strong class="mono">123456</strong>
          </p>

          <form class="form-grid" @submit.prevent="handleLogin">
            <div>
              <label class="field-label">Mã số nhân viên (MSNV)</label>
              <input v-model="loginForm.MSNV" type="text" class="input" required />
            </div>
            <div>
              <label class="field-label">Mật khẩu</label>
              <input v-model="loginForm.Password" type="password" class="input" required />
            </div>
            <button type="submit" class="btn btn-primary" style="margin-top: 6px">
              Đăng nhập
            </button>
          </form>
        </div>

        <div v-else>
          <section v-if="activeTab === 'books'">
            <div class="toolbar">
              <div class="toolbar-left">
                <input
                  v-model="bookSearch"
                  type="text"
                  class="input input-sm"
                  style="max-width: 240px"
                  placeholder="Tìm mã sách, tên sách, tác giả..."
                />
                <select v-model="bookCategoryFilter" class="input input-sm" style="width: auto">
                  <option value="">Tất cả chủ đề</option>
                  <option v-for="cat in categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
                </select>
                
                <button
                  class="btn btn-outline btn-sm"
                  :disabled="syncing"
                  @click="handleSyncBooks"
                >
                  {{ syncing ? 'Đang đồng bộ...' : 'Đồng bộ sách từ API' }}
                </button>
              </div>
              <button class="btn btn-primary btn-sm" @click="openBookModal()">
                + Thêm sách mới
              </button>
            </div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mã Sách</th>
                    <th>Tên Sách</th>
                    <th>Chủ Đề</th>
                    <th>Tác Giả</th>
                    <th>Nhà Xuất Bản</th>
                    <th>Năm XB</th>
                    <th>Đơn Giá</th>
                    <th>Số Quyển</th>
                    <th>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="b in filteredBooks" :key="b.MaSach">
                    <td class="mono" style="color: var(--primary); font-weight: 700">{{ b.MaSach }}</td>
                    <td style="font-weight: 600">{{ b.TenSach }}</td>
                    <td>{{ b.ChuDe || 'Tổng hợp' }}</td>
                    <td>{{ b.TacGia }}</td>
                    <td>{{ getNXBName(b.MaNXB) }}</td>
                    <td class="mono">{{ b.NamXuatBan }}</td>
                    <td class="mono">{{ formatMoney(b.DonGia) }}</td>
                    <td>
                      <span
                        class="badge"
                        :class="b.SoQuyen > 0 ? 'badge-success' : 'badge-danger'"
                      >
                        {{ b.SoQuyen }} cuốn
                      </span>
                    </td>
                    <td>
                      <div style="display: flex; gap: 6px">
                        <button class="btn btn-outline btn-sm" @click="openBookModal(b)">Sửa</button>
                        <button class="btn btn-danger-outline btn-sm" @click="removeBook(b)">Xóa</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section v-if="activeTab === 'borrow'">
            <div
              v-if="overdueBorrowsCount > 0"
              style="background: var(--warning-soft); border: 1px solid #fde68a; border-radius: 10px; padding: 10px 14px; margin-bottom: 14px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; font-size: 13px"
            >
              <div>
                <strong style="color: var(--warning)">
                  Có {{ overdueBorrowsCount }} phiếu mượn đã quá hạn trả sách (1-2 ngày+).
                </strong>
                Hệ thống tự động cảnh báo khi quá hạn 1-2 ngày hoặc bấm để gửi lại.
              </div>
              <button
                v-if="warnableOverdueCount > 0"
                class="btn btn-outline btn-sm"
                @click="handleSendAllWarnings"
              >
                Gửi cảnh báo quá hạn
              </button>
            </div>

            <div class="toolbar">
              <div class="toolbar-left">
                <input
                  v-model="borrowSearch"
                  type="text"
                  class="input input-sm"
                  style="max-width: 260px"
                  placeholder="Lọc theo Mã ĐG hoặc Mã sách..."
                />
                <select v-model="borrowFilter" class="input input-sm" style="width: auto">
                  <option value="all">Tất cả</option>
                  <option value="Đang mượn">Đang mượn</option>
                  <option value="Quá hạn">Quá hạn trả</option>
                  <option value="Đã trả">Đã trả</option>
                </select>
              </div>
              <button class="btn btn-primary btn-sm" @click="openDirectBorrowModal">
                + Tạo phiếu mượn
              </button>
            </div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mã ĐG</th>
                    <th>Độc Giả</th>
                    <th>Mã Sách</th>
                    <th>Tên Sách</th>
                    <th>Ngày Mượn</th>
                    <th>Ngày Trả</th>
                    <th>Trạng Thái</th>
                    <th>Tiền Phạt</th>
                    <th>Xử Lý</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="rec in filteredBorrows" :key="rec._id">
                    <td class="mono" style="font-weight: 700">{{ rec.MaDocGia }}</td>
                    <td>{{ getReaderName(rec.MaDocGia) }}</td>
                    <td class="mono" style="color: var(--primary); font-weight: 700">{{ rec.MaSach }}</td>
                    <td>{{ getBookTitle(rec.MaSach) }}</td>
                    <td>{{ formatDate(rec.NgayMuon) }}</td>
                    <td>{{ formatDate(rec.NgayTra) }}</td>
                    <td>
                      <span
                        class="badge"
                        :class="
                          rec.TrangThai === 'Đã trả'
                            ? 'badge-success'
                            : rec.SoNgayQuaHan >= 1
                            ? 'badge-danger'
                            : 'badge-warning'
                        "
                      >
                        {{
                          rec.TrangThai === 'Đã trả'
                            ? 'Đã trả'
                            : rec.SoNgayQuaHan >= 1
                            ? `Quá hạn ${rec.SoNgayQuaHan} ngày`
                            : 'Đang mượn'
                        }}
                      </span>
                      <div
                        v-if="rec.CanhBaoQuaHan && rec.TrangThai !== 'Đã trả'"
                        style="font-size: 11px; color: var(--danger); margin-top: 3px"
                      >
                        Đã gửi cảnh báo ({{ formatDate(rec.NgayGuiCanhBao) }})
                      </div>
                    </td>
                    <td>
                      <span
                        v-if="rec.TienPhat > 0"
                        class="mono"
                        style="color: var(--danger); font-weight: 700"
                      >
                        {{ formatMoney(rec.TienPhat) }}
                      </span>
                      <span v-else style="color: var(--muted)">0 đ</span>
                    </td>
                    <td>
                      <div style="display: flex; gap: 6px; flex-wrap: nowrap; white-space: nowrap">
                        <button
                          v-if="rec.TienPhat > 0"
                          class="btn btn-outline btn-sm"
                          @click="openQrForBorrow(rec)"
                        >
                          QR phạt
                        </button>
                        <button
                          v-if="rec.TrangThai !== 'Đã trả' && rec.SoNgayQuaHan >= 1 && !isReaderLocked(rec.MaDocGia) && rec.SoNgayQuaHan < 7"
                          class="btn btn-outline btn-sm"
                          @click="handleSendSingleWarning(rec)"
                        >
                          Gửi cảnh báo
                        </button>
                        <button
                          v-if="rec.TrangThai !== 'Đã trả'"
                          class="btn btn-success btn-sm"
                          @click="handleReturnBook(rec)"
                        >
                          Nhận trả sách
                        </button>
                        <button class="btn btn-danger-outline btn-sm" @click="removeBorrow(rec)">
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section v-if="activeTab === 'readers'">
            <div class="toolbar">
              <div class="toolbar-left">
                <input
                  v-model="readerSearch"
                  type="text"
                  class="input input-sm"
                  style="max-width: 280px"
                  placeholder="Tìm mã ĐG, tên, điện thoại..."
                />
              </div>
              <button class="btn btn-primary btn-sm" @click="openReaderModal()">
                + Thêm độc giả
              </button>
            </div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mã ĐG</th>
                    <th>Họ Lót</th>
                    <th>Tên</th>
                    <th>Phái</th>
                    <th>Ngày Sinh</th>
                    <th>Điện Thoại</th>
                    <th>Địa Chỉ</th>
                    <th>Trạng Thái</th>
                    <th>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="r in filteredReaders" :key="r.MaDocGia">
                    <td class="mono" style="font-weight: 700">{{ r.MaDocGia }}</td>
                    <td>{{ r.HoLot }}</td>
                    <td style="font-weight: 600">{{ r.Ten }}</td>
                    <td>{{ r.Phai }}</td>
                    <td class="mono">{{ formatDate(r.NgaySinh) }}</td>
                    <td class="mono">{{ r.DienThoai }}</td>
                    <td>{{ r.DiaChi }}</td>
                    <td>
                      <span
                        class="badge"
                        :class="r.BiKhoa ? 'badge-danger' : 'badge-success'"
                      >
                        {{ r.BiKhoa ? 'Đã khóa' : 'Hoạt động' }}
                      </span>
                      <div
                        v-if="r.BiKhoa && r.LyDoKhoa"
                        style="font-size: 11px; color: var(--danger); margin-top: 3px; max-width: 180px"
                      >
                        {{ r.LyDoKhoa }}
                      </div>
                    </td>
                    <td>
                      <div style="display: flex; gap: 6px; flex-wrap: nowrap; white-space: nowrap">
                        <button
                          class="btn btn-sm"
                          :class="r.BiKhoa ? 'btn-success' : 'btn-danger-outline'"
                          @click="handleToggleLockReader(r)"
                        >
                          {{ r.BiKhoa ? 'Mở khóa' : 'Khóa TK' }}
                        </button>
                        <button class="btn btn-outline btn-sm" @click="openReaderModal(r)">Sửa</button>
                        <button class="btn btn-danger-outline btn-sm" @click="removeReader(r)">Xóa</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section v-if="activeTab === 'publishers'">
            <div class="toolbar">
              <div style="font-size: 13px; color: var(--muted)">
                Danh sách Nhà Xuất Bản (NhaXuatBan)
              </div>
              <button class="btn btn-primary btn-sm" @click="openPublisherModal()">
                + Thêm NXB
              </button>
            </div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Mã NXB</th>
                    <th>Tên Nhà Xuất Bản</th>
                    <th>Địa Chỉ</th>
                    <th>Số Đầu Sách</th>
                    <th>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="n in publishers" :key="n.MaNXB">
                    <td class="mono" style="color: var(--primary); font-weight: 700">{{ n.MaNXB }}</td>
                    <td style="font-weight: 600">{{ n.TenNXB }}</td>
                    <td>{{ n.DiaChi }}</td>
                    <td>{{ countBooksByNXB(n.MaNXB) }} tựa</td>
                    <td>
                      <div style="display: flex; gap: 6px">
                        <button class="btn btn-outline btn-sm" @click="openPublisherModal(n)">Sửa</button>
                        <button class="btn btn-danger-outline btn-sm" @click="removePublisher(n)">Xóa</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section v-if="activeTab === 'staff'">
            <div class="toolbar">
              <div style="font-size: 13px; color: var(--muted)">
                Danh sách Nhân Viên (NhanVien)
              </div>
              <button class="btn btn-primary btn-sm" @click="openStaffModal()">
                + Thêm nhân viên
              </button>
            </div>

            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>MSNV</th>
                    <th>Họ Tên</th>
                    <th>Chức Vụ</th>
                    <th>Điện Thoại</th>
                    <th>Địa Chỉ</th>
                    <th>Thao Tác</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="s in staffs" :key="s.MSNV">
                    <td class="mono" style="font-weight: 700">{{ s.MSNV }}</td>
                    <td style="font-weight: 600">{{ s.HoTenNV }}</td>
                    <td>{{ s.Chucvu }}</td>
                    <td class="mono">{{ s.SoDienThoai }}</td>
                    <td>{{ s.Diachi }}</td>
                    <td>
                      <div style="display: flex; gap: 6px">
                        <button class="btn btn-outline btn-sm" @click="openStaffModal(s)">Sửa</button>
                        <button class="btn btn-danger-outline btn-sm" @click="removeStaff(s)">Xóa</button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </main>

    <div v-if="bookModal.show" class="modal-backdrop" @click.self="bookModal.show = false">
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div class="modal-title">{{ bookModal.isEdit ? 'Sửa sách' : 'Thêm sách mới' }}</div>
          <button class="close-btn" @click="bookModal.show = false">&times;</button>
        </div>
        <form class="form-grid" @submit.prevent="saveBook">
          <div class="form-row-2">
            <div>
              <label class="field-label">Mã Sách</label>
              <input v-model="bookModal.data.MaSach" type="text" class="input input-sm mono" :readonly="bookModal.isEdit" required />
            </div>
            <div>
              <label class="field-label">Nhà Xuất Bản</label>
              <select v-model="bookModal.data.MaNXB" class="input input-sm" required>
                <option v-for="n in publishers" :key="n.MaNXB" :value="n.MaNXB">{{ n.TenNXB }}</option>
              </select>
            </div>
          </div>
          <div>
            <label class="field-label">Tên Sách</label>
            <input v-model="bookModal.data.TenSach" type="text" class="input input-sm" required />
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label">Tác Giả</label>
              <input v-model="bookModal.data.TacGia" type="text" class="input input-sm" required />
            </div>
            <div>
              <label class="field-label">Chủ Đề</label>
              <select v-model="bookModal.data.ChuDe" class="input input-sm" required>
                <option v-for="cat in categoryOptions" :key="cat" :value="cat">{{ cat }}</option>
              </select>
            </div>
          </div>
          <div class="form-row-3">
            <div>
              <label class="field-label">Đơn Giá</label>
              <input v-model.number="bookModal.data.DonGia" type="number" min="0" class="input input-sm" required />
            </div>
            <div>
              <label class="field-label">Số Quyển</label>
              <input v-model.number="bookModal.data.SoQuyen" type="number" min="0" class="input input-sm" required />
            </div>
            <div>
              <label class="field-label">Năm XB</label>
              <input v-model.number="bookModal.data.NamXuatBan" type="number" min="1800" max="2099" class="input input-sm" required />
            </div>
          </div>
          <div>
            <label class="field-label">Ảnh bìa (URL)</label>
            <input v-model="bookModal.data.HinhAnh" type="text" class="input input-sm" />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px">
            <button type="button" class="btn btn-outline btn-sm" @click="bookModal.show = false">Hủy</button>
            <button type="submit" class="btn btn-primary btn-sm">Lưu</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="readerModal.show" class="modal-backdrop" @click.self="readerModal.show = false">
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div class="modal-title">{{ readerModal.isEdit ? 'Sửa độc giả' : 'Thêm độc giả' }}</div>
          <button class="close-btn" @click="readerModal.show = false">&times;</button>
        </div>
        <form class="form-grid" @submit.prevent="saveReader">
          <div class="form-row-2">
            <div>
              <label class="field-label">Mã Độc Giả</label>
              <input v-model="readerModal.data.MaDocGia" type="text" class="input input-sm mono" :readonly="readerModal.isEdit" required />
            </div>
            <div>
              <label class="field-label">Phái</label>
              <select v-model="readerModal.data.Phai" class="input input-sm">
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label">Họ Lót</label>
              <input v-model="readerModal.data.HoLot" type="text" class="input input-sm" required />
            </div>
            <div>
              <label class="field-label">Tên</label>
              <input v-model="readerModal.data.Ten" type="text" class="input input-sm" required />
            </div>
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label">Ngày Sinh</label>
              <input v-model="readerModal.data.NgaySinh" type="date" class="input input-sm" />
            </div>
            <div>
              <label class="field-label">Điện Thoại</label>
              <input v-model="readerModal.data.DienThoai" type="text" class="input input-sm" required />
            </div>
          </div>
          <div>
            <label class="field-label">Địa Chỉ</label>
            <input v-model="readerModal.data.DiaChi" type="text" class="input input-sm" />
          </div>
          <div>
            <label class="field-label">Mật Khẩu {{ readerModal.isEdit ? '(Để trống nếu giữ nguyên)' : '' }}</label>
            <input v-model="readerModal.data.Password" type="password" class="input input-sm" placeholder="Mặc định 123456" />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px">
            <button type="button" class="btn btn-outline btn-sm" @click="readerModal.show = false">Hủy</button>
            <button type="submit" class="btn btn-primary btn-sm">Lưu</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="publisherModal.show" class="modal-backdrop" @click.self="publisherModal.show = false">
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div class="modal-title">{{ publisherModal.isEdit ? 'Sửa NXB' : 'Thêm NXB' }}</div>
          <button class="close-btn" @click="publisherModal.show = false">&times;</button>
        </div>
        <form class="form-grid" @submit.prevent="savePublisher">
          <div>
            <label class="field-label">Mã NXB</label>
            <input v-model="publisherModal.data.MaNXB" type="text" class="input input-sm mono" :readonly="publisherModal.isEdit" required />
          </div>
          <div>
            <label class="field-label">Tên Nhà Xuất Bản</label>
            <input v-model="publisherModal.data.TenNXB" type="text" class="input input-sm" required />
          </div>
          <div>
            <label class="field-label">Địa Chỉ</label>
            <input v-model="publisherModal.data.DiaChi" type="text" class="input input-sm" />
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px">
            <button type="button" class="btn btn-outline btn-sm" @click="publisherModal.show = false">Hủy</button>
            <button type="submit" class="btn btn-primary btn-sm">Lưu</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="staffModal.show" class="modal-backdrop" @click.self="staffModal.show = false">
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div class="modal-title">{{ staffModal.isEdit ? 'Sửa nhân viên' : 'Thêm nhân viên' }}</div>
          <button class="close-btn" @click="staffModal.show = false">&times;</button>
        </div>
        <form class="form-grid" @submit.prevent="saveStaff">
          <div class="form-row-2">
            <div>
              <label class="field-label">MSNV</label>
              <input v-model="staffModal.data.MSNV" type="text" class="input input-sm mono" :readonly="staffModal.isEdit" required />
            </div>
            <div>
              <label class="field-label">Chức Vụ</label>
              <input v-model="staffModal.data.Chucvu" type="text" class="input input-sm" required />
            </div>
          </div>
          <div>
            <label class="field-label">Họ Tên</label>
            <input v-model="staffModal.data.HoTenNV" type="text" class="input input-sm" required />
          </div>
          <div>
            <label class="field-label">Mật Khẩu {{ staffModal.isEdit ? '(Để trống nếu giữ nguyên)' : '' }}</label>
            <input v-model="staffModal.data.Password" type="password" class="input input-sm" :required="!staffModal.isEdit" />
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label">Số Điện Thoại</label>
              <input v-model="staffModal.data.SoDienThoai" type="text" class="input input-sm" />
            </div>
            <div>
              <label class="field-label">Địa Chỉ</label>
              <input v-model="staffModal.data.Diachi" type="text" class="input input-sm" />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px">
            <button type="button" class="btn btn-outline btn-sm" @click="staffModal.show = false">Hủy</button>
            <button type="submit" class="btn btn-primary btn-sm">Lưu</button>
          </div>
        </form>
      </div>
    </div>

    <div v-if="borrowModal.show" class="modal-backdrop" @click.self="borrowModal.show = false">
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div class="modal-title">Tạo phiếu mượn tại quầy</div>
          <button class="close-btn" @click="borrowModal.show = false">&times;</button>
        </div>
        <form class="form-grid" @submit.prevent="saveDirectBorrow">
          <div>
            <label class="field-label">Độc Giả</label>
            <select v-model="borrowModal.data.MaDocGia" class="input input-sm" required>
              <option v-for="r in readers" :key="r.MaDocGia" :value="r.MaDocGia">
                {{ r.MaDocGia }} - {{ r.HoLot }} {{ r.Ten }}
              </option>
            </select>
          </div>
          <div>
            <label class="field-label">Sách Mượn</label>
            <select v-model="borrowModal.data.MaSach" class="input input-sm" required>
              <option
                v-for="b in books.filter((item) => item.SoQuyen > 0)"
                :key="b.MaSach"
                :value="b.MaSach"
              >
                {{ b.MaSach }} - {{ b.TenSach }} (Còn {{ b.SoQuyen }})
              </option>
            </select>
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label">Ngày Mượn</label>
              <input
                v-model="borrowModal.data.NgayMuon"
                type="date"
                :min="minBorrowDate"
                :max="maxBorrowDate"
                class="input input-sm"
                required
              />
            </div>
            <div>
              <label class="field-label">Hạn Trả</label>
              <input
                v-model="borrowModal.data.NgayTra"
                type="date"
                :min="borrowModal.data.NgayMuon"
                :max="maxModalReturnDate"
                class="input input-sm"
                required
              />
            </div>
          </div>
          <div style="display: flex; justify-content: flex-end; gap: 8px; margin-top: 8px">
            <button type="button" class="btn btn-outline btn-sm" @click="borrowModal.show = false">Hủy</button>
            <button type="submit" class="btn btn-primary btn-sm">Tạo phiếu</button>
          </div>
        </form>
      </div>
    </div>

    <QrPaymentModal
      :show="qrModal.show"
      :amount="qrModal.amount"
      :ma-doc-gia="qrModal.maDocGia"
      :overdue-books="qrModal.overdueBooks"
      @close="qrModal.show = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue';
import { api } from '../services/api.js';
import QrPaymentModal from '../components/QrPaymentModal.vue';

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

const minBorrowDate = toLocalYMD(new Date());
const maxBorrowDate = addDaysYMD(minBorrowDate, 7);

const staff = ref(JSON.parse(localStorage.getItem('staff_info') || 'null'));
const loginForm = ref({ MSNV: 'NV001', Password: '123456' });
const activeTab = ref('books');
const syncing = ref(false);
const syncQuery = ref('');

const books = ref([]);
const publishers = ref([]);
const readers = ref([]);
const staffs = ref([]);
const borrows = ref([]);

const bookSearch = ref('');
const bookCategoryFilter = ref('');
const categoryOptions = [
  'Kinh doanh & Khởi nghiệp',
  'Công nghệ & Lập trình',
  'Kỹ năng & Phát triển',
  'Tổng hợp'
];
const borrowSearch = ref('');
const borrowFilter = ref('all');
const readerSearch = ref('');
const toast = ref({ message: '', type: 'success' });

const bookModal = ref({ show: false, isEdit: false, data: {} });
const readerModal = ref({ show: false, isEdit: false, data: {} });
const publisherModal = ref({ show: false, isEdit: false, data: {} });
const staffModal = ref({ show: false, isEdit: false, data: {} });
const borrowModal = ref({ show: false, data: {} });
const qrModal = ref({ show: false, amount: 0, maDocGia: '', overdueBooks: [] });

function showToast(message, type = 'success') {
  toast.value = { message, type };
  setTimeout(() => {
    toast.value.message = '';
  }, 2600);
}

function getNXBName(maNXB) {
  const found = publishers.value.find((n) => n.MaNXB === maNXB);
  return found ? found.TenNXB : maNXB;
}

function getBookTitle(maSach) {
  const found = books.value.find((b) => b.MaSach === maSach);
  return found ? found.TenSach : maSach;
}

function getReaderName(maDG) {
  const found = readers.value.find((r) => r.MaDocGia === maDG);
  return found ? `${found.HoLot} ${found.Ten}` : maDG;
}

function isReaderLocked(maDG) {
  const found = readers.value.find((r) => r.MaDocGia === maDG);
  return Boolean(found?.BiKhoa);
}

function countBooksByNXB(maNXB) {
  return books.value.filter((b) => b.MaNXB === maNXB).length;
}

function formatMoney(amount) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount || 0);
}

function formatDate(dStr) {
  if (!dStr) return '---';
  const parts = dStr.split('-');
  if (parts.length !== 3) return dStr;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const pendingCount = computed(() => borrows.value.filter((r) => r.TrangThai !== 'Đã trả').length);

const overdueBorrowsCount = computed(
  () => borrows.value.filter((r) => r.TrangThai === 'Đang mượn' && r.SoNgayQuaHan >= 1).length
);

const warnableOverdueCount = computed(
  () =>
    borrows.value.filter(
      (r) =>
        r.TrangThai === 'Đang mượn' &&
        r.SoNgayQuaHan >= 1 &&
        r.SoNgayQuaHan < 7 &&
        !isReaderLocked(r.MaDocGia)
    ).length
);

const filteredBooks = computed(() => {
  const q = bookSearch.value.toLowerCase().trim();
  return books.value.filter((b) => {
    const cat = b.ChuDe || 'Tổng hợp';
    const matchQ =
      !q ||
      b.TenSach.toLowerCase().includes(q) ||
      b.TacGia.toLowerCase().includes(q) ||
      b.MaSach.toLowerCase().includes(q) ||
      cat.toLowerCase().includes(q);
    const matchCat = !bookCategoryFilter.value || cat === bookCategoryFilter.value;
    return matchQ && matchCat;
  });
});

const filteredBorrows = computed(() => {
  const q = borrowSearch.value.toLowerCase().trim();
  return borrows.value.filter((r) => {
    const matchQ = !q || r.MaDocGia.toLowerCase().includes(q) || r.MaSach.toLowerCase().includes(q);
    let matchStatus = true;
    if (borrowFilter.value === 'Quá hạn') {
      matchStatus = r.TrangThai === 'Đang mượn' && r.SoNgayQuaHan >= 1;
    } else if (borrowFilter.value !== 'all') {
      matchStatus = r.TrangThai === borrowFilter.value;
    }
    return matchQ && matchStatus;
  });
});

const filteredReaders = computed(() => {
  const q = readerSearch.value.toLowerCase().trim();
  return readers.value.filter(
    (r) =>
      !q ||
      r.MaDocGia.toLowerCase().includes(q) ||
      r.Ten.toLowerCase().includes(q) ||
      r.HoLot.toLowerCase().includes(q) ||
      r.DienThoai.includes(q)
  );
});

async function loadAll() {
  if (!staff.value) return;
  try {
    const [b, p, r, s, m] = await Promise.all([
      api.getBooks(),
      api.getPublishers(),
      api.getReaders(),
      api.getStaffs(),
      api.getBorrows()
    ]);
    books.value = b;
    publishers.value = p;
    readers.value = r;
    staffs.value = s;
    borrows.value = m;
  } catch (err) {
    if (err.message.includes('đăng nhập')) {
      logout();
    } else {
      showToast(err.message, 'error');
    }
  }
}

async function handleLogin() {
  try {
    const res = await api.staffLogin(loginForm.value);
    localStorage.setItem('staff_token', res.token);
    localStorage.setItem('staff_info', JSON.stringify(res.nhanVien));
    staff.value = res.nhanVien;
    showToast(`Chào ${res.nhanVien.HoTenNV}`);
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function logout() {
  localStorage.removeItem('staff_token');
  localStorage.removeItem('staff_info');
  staff.value = null;
}

async function handleSyncBooks() {
  syncing.value = true;
  try {
    const res = await api.syncBooks(syncQuery.value.trim());
    showToast(res.message);
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    syncing.value = false;
  }
}

function openBookModal(book = null) {
  if (book) {
    bookModal.value = { show: true, isEdit: true, data: { ChuDe: 'Tổng hợp', ...book } };
  } else {
    bookModal.value = {
      show: true,
      isEdit: false,
      data: {
        MaSach: `S${String(books.value.length + 1).padStart(3, '0')}`,
        TenSach: '',
        TacGia: '',
        ChuDe: 'Kinh doanh & Khởi nghiệp',
        DonGia: 100000,
        SoQuyen: 5,
        NamXuatBan: 2025,
        MaNXB: publishers.value[0]?.MaNXB || 'NXB01',
        HinhAnh: ''
      }
    };
  }
}

async function saveBook() {
  try {
    if (bookModal.value.isEdit) {
      await api.updateBook(bookModal.value.data.MaSach, bookModal.value.data);
      showToast('Đã cập nhật sách');
    } else {
      await api.createBook(bookModal.value.data);
      showToast('Đã thêm sách mới');
    }
    bookModal.value.show = false;
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removeBook(book) {
  if (!confirm(`Xóa sách "${book.TenSach}"?`)) return;
  try {
    await api.deleteBook(book.MaSach);
    showToast('Đã xóa sách');
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openDirectBorrowModal() {
  borrowModal.value = {
    show: true,
    data: {
      MaDocGia: readers.value[0]?.MaDocGia || '',
      MaSach: books.value.find((b) => b.SoQuyen > 0)?.MaSach || '',
      NgayMuon: minBorrowDate,
      NgayTra: addDaysYMD(minBorrowDate, 14)
    }
  };
}

watch(
  () => borrowModal.value.data?.NgayMuon,
  (newDate) => {
    if (borrowModal.value.show && newDate && /^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      borrowModal.value.data.NgayTra = addDaysYMD(newDate, 14);
    }
  }
);

const maxModalReturnDate = computed(() =>
  borrowModal.value.data?.NgayMuon ? addDaysYMD(borrowModal.value.data.NgayMuon, 14) : ''
);

async function saveDirectBorrow() {
  if (borrowModal.value.data.NgayMuon < minBorrowDate || borrowModal.value.data.NgayMuon > maxBorrowDate) {
    showToast('Ngày mượn phải từ hôm nay đến tối đa 7 ngày tới', 'error');
    return;
  }
  if (borrowModal.value.data.NgayTra < borrowModal.value.data.NgayMuon || borrowModal.value.data.NgayTra > maxModalReturnDate.value) {
    showToast('Ngày trả tối đa 14 ngày tính từ ngày mượn', 'error');
    return;
  }
  try {
    await api.createBorrow(borrowModal.value.data);
    borrowModal.value.show = false;
    showToast('Đã tạo phiếu mượn');
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleReturnBook(rec) {
  try {
    await api.returnBorrow(rec._id);
    showToast('Đã xác nhận trả sách');
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleSendAllWarnings() {
  try {
    const res = await api.sendOverdueWarnings();
    showToast(res.message);
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleSendSingleWarning(rec) {
  try {
    await api.sendBorrowWarning(rec._id);
    showToast(`Đã gửi cảnh báo cho ${rec.MaDocGia}`);
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openQrForBorrow(rec) {
  qrModal.value = {
    show: true,
    amount: rec.TienPhat || 0,
    maDocGia: rec.MaDocGia,
    overdueBooks: [
      {
        MaSach: rec.MaSach,
        TenSach: getBookTitle(rec.MaSach),
        SoNgayQuaHan: rec.SoNgayQuaHan || Math.round((rec.TienPhat || 0) / 10000),
        TienPhat: rec.TienPhat || 0
      }
    ]
  };
}

async function handleToggleLockReader(r) {
  if (r.BiKhoa) {
    if (!confirm(`Mở khóa tài khoản độc giả ${r.MaDocGia}?`)) return;
    try {
      await api.toggleLockReader(r.MaDocGia, { BiKhoa: false, LyDoKhoa: '' });
      showToast(`Đã mở khóa ${r.MaDocGia}`);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
    return;
  }
  const reason = prompt(`Nhập lý do khóa tài khoản ${r.MaDocGia}:`, 'Vi phạm quy định thư viện');
  if (reason === null) return;
  try {
    await api.toggleLockReader(r.MaDocGia, {
      BiKhoa: true,
      LyDoKhoa: reason.trim() || 'Bị khóa bởi quản trị viên'
    });
    showToast(`Đã khóa tài khoản ${r.MaDocGia}`);
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removeBorrow(rec) {
  if (!confirm('Xóa bản ghi mượn sách này?')) return;
  try {
    await api.deleteBorrow(rec._id);
    showToast('Đã xóa phiếu mượn');
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openReaderModal(reader = null) {
  if (reader) {
    readerModal.value = { show: true, isEdit: true, data: { ...reader, Password: '' } };
  } else {
    readerModal.value = {
      show: true,
      isEdit: false,
      data: {
        MaDocGia: `DG${String(readers.value.length + 1).padStart(3, '0')}`,
        HoLot: '',
        Ten: '',
        NgaySinh: '2003-01-01',
        Phai: 'Nam',
        DiaChi: '',
        DienThoai: '',
        Password: ''
      }
    };
  }
}

async function saveReader() {
  try {
    if (readerModal.value.isEdit) {
      await api.updateReader(readerModal.value.data.MaDocGia, readerModal.value.data);
      showToast('Đã cập nhật độc giả');
    } else {
      await api.createReader(readerModal.value.data);
      showToast('Đã thêm độc giả');
    }
    readerModal.value.show = false;
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removeReader(r) {
  if (!confirm(`Xóa độc giả ${r.HoLot} ${r.Ten}?`)) return;
  try {
    await api.deleteReader(r.MaDocGia);
    showToast('Đã xóa độc giả');
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openPublisherModal(nxb = null) {
  if (nxb) {
    publisherModal.value = { show: true, isEdit: true, data: { ...nxb } };
  } else {
    publisherModal.value = {
      show: true,
      isEdit: false,
      data: {
        MaNXB: `NXB${String(publishers.value.length + 1).padStart(2, '0')}`,
        TenNXB: '',
        DiaChi: ''
      }
    };
  }
}

async function savePublisher() {
  try {
    if (publisherModal.value.isEdit) {
      await api.updatePublisher(publisherModal.value.data.MaNXB, publisherModal.value.data);
      showToast('Đã cập nhật NXB');
    } else {
      await api.createPublisher(publisherModal.value.data);
      showToast('Đã thêm NXB');
    }
    publisherModal.value.show = false;
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removePublisher(nxb) {
  if (!confirm(`Xóa NXB ${nxb.TenNXB}?`)) return;
  try {
    await api.deletePublisher(nxb.MaNXB);
    showToast('Đã xóa NXB');
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

function openStaffModal(st = null) {
  if (st) {
    staffModal.value = { show: true, isEdit: true, data: { ...st, Password: '' } };
  } else {
    staffModal.value = {
      show: true,
      isEdit: false,
      data: {
        MSNV: `NV${String(staffs.value.length + 1).padStart(3, '0')}`,
        HoTenNV: '',
        Password: '',
        Chucvu: 'Thủ thư',
        Diachi: '',
        SoDienThoai: ''
      }
    };
  }
}

async function saveStaff() {
  try {
    if (staffModal.value.isEdit) {
      await api.updateStaff(staffModal.value.data.MSNV, staffModal.value.data);
      showToast('Đã cập nhật nhân viên');
    } else {
      await api.createStaff(staffModal.value.data);
      showToast('Đã thêm nhân viên');
    }
    staffModal.value.show = false;
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function removeStaff(st) {
  if (!confirm(`Xóa nhân viên ${st.HoTenNV}?`)) return;
  try {
    await api.deleteStaff(st.MSNV);
    showToast('Đã xóa nhân viên');
    await loadAll();
  } catch (err) {
    showToast(err.message, 'error');
  }
}

onMounted(loadAll);
</script>
