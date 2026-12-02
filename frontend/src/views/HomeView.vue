<template>
  <div class="page-shell">
    <div v-if="toast.message" class="toast" :class="toast.type">
      {{ toast.message }}
    </div>

    <header class="header">
      <div class="container header-inner">
        <router-link to="/" class="brand">
          <div class="brand-mark">TS</div>
          <div>
            <div class="brand-title">Trạm <span>sách</span></div>
            <div class="brand-sub">Mượn Sách Trực Tuyến</div>
          </div>
        </router-link>

        <div class="search-box">
          <input
            v-model="searchQuery"
            type="text"
            class="input"
            placeholder="Tìm tên sách, tác giả, nhà xuất bản, mã sách..."
          />
        </div>

        <div class="actions">
          <button class="btn btn-ghost" @click="openReaderModal">
            <span>{{ currentReader ? currentReader.HoLot + ' ' + currentReader.Ten : 'Độc giả' }}</span>
          </button>

          <button class="btn btn-ghost" @click="openHistoryModal">
            <span>Lịch sử mượn</span>
          </button>

          <button class="btn btn-primary" @click="isCartOpen = true">
            <span>Phiếu mượn</span>
            <span class="count-pill">{{ borrowCart.length }}</span>
          </button>

          <router-link to="/admin" class="btn btn-outline btn-sm">
            Thủ thư
          </router-link>
        </div>
      </div>
    </header>

    <div class="filter-bar">
      <div class="container filter-inner">
        <div class="pill-list">
          <button
            class="pill"
            :class="{ active: selectedNXB === '' }"
            @click="selectedNXB = ''"
          >
            Tất cả ({{ books.length }})
          </button>
          <button
            v-for="nxb in publishers"
            :key="nxb.MaNXB"
            class="pill"
            :class="{ active: selectedNXB === nxb.MaNXB }"
            @click="selectedNXB = nxb.MaNXB"
          >
            {{ nxb.TenNXB }} ({{ countBooksByNXB(nxb.MaNXB) }})
          </button>
        </div>

        <div class="filter-controls">
          <label class="checkbox-label">
            <input v-model="onlyAvailable" type="checkbox" />
            <span>Chỉ hiện sách còn</span>
          </label>

          <select v-model="sortBy" class="input input-sm" style="width: auto">
            <option value="newest">Năm XB mới nhất</option>
            <option value="priceAsc">Giá cọc: Thấp đến cao</option>
            <option value="priceDesc">Giá cọc: Cao đến thấp</option>
          </select>
        </div>
      </div>
    </div>

    <main class="main-content">
      <div class="container">
        <div class="status-row">
          <div>
            Hiển thị <strong>{{ filteredBooks.length }}</strong> đầu sách
            <span v-if="searchQuery"> với từ khóa "{{ searchQuery }}"</span>
            <span v-if="selectedNXB"> thuộc {{ getNXBName(selectedNXB) }}</span>
          </div>
          <button
            v-if="searchQuery || selectedNXB || onlyAvailable"
            class="btn btn-ghost btn-sm"
            style="color: var(--primary)"
            @click="resetFilters"
          >
            Xóa bộ lọc
          </button>
        </div>

        <div v-if="loading" class="empty-state">
          Đang tải dữ liệu sách từ Trạm sách...
        </div>

        <div v-else-if="filteredBooks.length > 0" class="book-grid">
          <article v-for="book in filteredBooks" :key="book.MaSach" class="book-card">
            <div class="book-cover" @click="selectedBook = book">
              <img
                v-if="book.HinhAnh && !failedImages[book.MaSach]"
                :src="book.HinhAnh"
                :alt="book.TenSach"
                loading="lazy"
                @error="failedImages[book.MaSach] = true"
              />
              <div v-else class="cover-fallback">{{ book.TenSach }}</div>

              <span v-if="book.SoQuyen > 0" class="badge badge-stock">
                Còn {{ book.SoQuyen }} cuốn
              </span>
              <span v-else class="badge badge-empty">Tạm hết</span>

              <span class="badge badge-code">{{ book.MaSach }}</span>
            </div>

            <div class="book-body">
              <div>
                <h3 class="book-title" :title="book.TenSach" @click="selectedBook = book">
                  {{ book.TenSach }}
                </h3>
                <div class="book-meta">{{ book.TacGia }}</div>
                <div class="book-meta">{{ getNXBName(book.MaNXB) }} ({{ book.NamXuatBan }})</div>
              </div>

              <div class="book-footer">
                <div>
                  <div class="price-label">Giá cọc</div>
                  <div class="price-value">{{ formatMoney(book.DonGia) }}</div>
                </div>

                <button
                  class="btn btn-primary btn-sm"
                  :disabled="book.SoQuyen <= 0"
                  @click="addToCart(book)"
                >
                  + Mượn
                </button>
              </div>
            </div>
          </article>
        </div>

        <div v-else class="empty-state">
          <div style="font-weight: 600; color: var(--text); margin-bottom: 6px">
            Không tìm thấy sách phù hợp
          </div>
          <p style="font-size: 13px; margin-bottom: 14px">
            Thử đổi từ khóa hoặc tắt bớt bộ lọc đang chọn.
          </p>
          <button class="btn btn-primary btn-sm" @click="resetFilters">
            Xem tất cả sách
          </button>
        </div>
      </div>
    </main>

    <div v-if="selectedBook" class="modal-backdrop" @click.self="selectedBook = null">
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">Chi tiết đầu sách</div>
          <button class="close-btn" @click="selectedBook = null">&times;</button>
        </div>

        <div class="detail-layout">
          <div class="detail-cover">
            <img
              v-if="selectedBook.HinhAnh && !failedImages[selectedBook.MaSach]"
              :src="selectedBook.HinhAnh"
              :alt="selectedBook.TenSach"
            />
            <div v-else class="cover-fallback">{{ selectedBook.TenSach }}</div>
          </div>

          <div style="flex: 1">
            <span class="badge mono" style="background: #f1f5f9; margin-bottom: 6px">
              {{ selectedBook.MaSach }}
            </span>
            <h2 style="font-size: 18px; margin-bottom: 4px">{{ selectedBook.TenSach }}</h2>

            <div class="info-box">
              <div><strong>Tác giả:</strong> {{ selectedBook.TacGia }}</div>
              <div>
                <strong>Nhà xuất bản:</strong>
                {{ getNXBName(selectedBook.MaNXB) }} ({{ selectedBook.MaNXB }})
              </div>
              <div><strong>Năm xuất bản:</strong> {{ selectedBook.NamXuatBan }}</div>
              <div>
                <strong>Đơn giá cọc:</strong>
                <span class="mono" style="color: var(--primary); font-weight: 700">
                  {{ formatMoney(selectedBook.DonGia) }}
                </span>
              </div>
              <div>
                <strong>Kho:</strong>
                <span :style="{ color: selectedBook.SoQuyen > 0 ? 'var(--success)' : 'var(--danger)', fontWeight: 700 }">
                  {{ selectedBook.SoQuyen > 0 ? `Còn ${selectedBook.SoQuyen} quyển` : 'Tạm hết sách' }}
                </span>
              </div>
            </div>

            <p style="font-size: 13px; color: var(--muted); margin-bottom: 16px">
              {{ selectedBook.MoTa }}
            </p>

            <div style="display: flex; gap: 8px">
              <button
                class="btn btn-primary"
                style="flex: 1"
                :disabled="selectedBook.SoQuyen <= 0"
                @click="addToCart(selectedBook); selectedBook = null"
              >
                Thêm vào phiếu mượn
              </button>
              <button class="btn btn-outline" @click="selectedBook = null">Đóng</button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="isCartOpen" class="drawer-backdrop" @click.self="isCartOpen = false">
      <div class="drawer-card">
        <div class="drawer-header">
          <div class="modal-title">Phiếu mượn sách ({{ borrowCart.length }})</div>
          <button class="close-btn" @click="isCartOpen = false">&times;</button>
        </div>

        <div class="drawer-body">
          <div>
            <div style="display: flex; justify-content: space-between; font-size: 13px; margin-bottom: 8px">
              <strong>Sách đã chọn</strong>
              <button
                v-if="borrowCart.length > 0"
                class="btn btn-ghost btn-sm"
                style="color: var(--danger); padding: 0 4px"
                @click="borrowCart = []"
              >
                Xóa tất cả
              </button>
            </div>

            <div v-if="borrowCart.length === 0" class="empty-state" style="padding: 24px 12px; font-size: 13px">
              Chưa có cuốn sách nào trong phiếu mượn.
            </div>

            <div v-else class="form-grid">
              <div v-for="(item, idx) in borrowCart" :key="item.MaSach" class="cart-item">
                <div style="min-width: 0; flex: 1">
                  <div style="font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis">
                    {{ item.TenSach }}
                  </div>
                  <div class="mono" style="font-size: 11px; color: var(--muted)">
                    {{ item.MaSach }} · {{ formatMoney(item.DonGia) }}
                  </div>
                </div>
                <button class="btn btn-danger-outline btn-sm" @click="borrowCart.splice(idx, 1)">
                  Bỏ
                </button>
              </div>
            </div>
          </div>

          <div style="border-top: 1px solid var(--border); padding-top: 14px" class="form-grid">
            <div style="display: flex; justify-content: space-between; align-items: center">
              <strong style="font-size: 13px">Thông tin độc giả</strong>
              <button class="btn btn-ghost btn-sm" style="color: var(--primary)" @click="openReaderModal">
                Đổi / Đăng ký thẻ
              </button>
            </div>

            <div class="form-row-3">
              <div>
                <label class="field-label">Mã ĐG</label>
                <input v-model="borrowForm.MaDocGia" type="text" class="input input-sm mono" />
              </div>
              <div>
                <label class="field-label">Họ lót</label>
                <input v-model="borrowForm.HoLot" type="text" class="input input-sm" />
              </div>
              <div>
                <label class="field-label">Tên</label>
                <input v-model="borrowForm.Ten" type="text" class="input input-sm" />
              </div>
            </div>

            <div class="form-row-2">
              <div>
                <label class="field-label">Điện thoại</label>
                <input v-model="borrowForm.DienThoai" type="text" class="input input-sm" />
              </div>
              <div>
                <label class="field-label">Phái</label>
                <select v-model="borrowForm.Phai" class="input input-sm">
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                </select>
              </div>
            </div>

            <div>
              <label class="field-label">Địa chỉ</label>
              <input v-model="borrowForm.DiaChi" type="text" class="input input-sm" />
            </div>

            <div class="form-row-2" style="background: var(--warning-soft); padding: 10px; border-radius: 8px">
              <div>
                <label class="field-label">Ngày mượn</label>
                <input v-model="borrowForm.NgayMuon" type="date" class="input input-sm" />
              </div>
              <div>
                <label class="field-label">Ngày hẹn trả</label>
                <input v-model="borrowForm.NgayTra" type="date" class="input input-sm" />
              </div>
            </div>
          </div>
        </div>

        <div class="drawer-footer">
          <div style="display: flex; justify-content: space-between; font-size: 13px">
            <span>Tổng tiền cọc:</span>
            <strong class="mono" style="color: var(--primary); font-size: 15px">
              {{ formatMoney(totalDeposit) }}
            </strong>
          </div>
          <button
            class="btn btn-primary"
            style="width: 100%"
            :disabled="borrowCart.length === 0 || submittingBorrow"
            @click="submitBorrowOrder"
          >
            {{ submittingBorrow ? 'Đang gửi phiếu...' : 'Xác nhận mượn sách' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="isReaderModalOpen" class="modal-backdrop" @click.self="isReaderModalOpen = false">
      <div class="modal-card modal-sm">
        <div class="modal-header">
          <div class="modal-title">{{ readerMode === 'login' ? 'Đăng nhập thẻ độc giả' : 'Đăng ký thẻ độc giả mới' }}</div>
          <button class="close-btn" @click="isReaderModalOpen = false">&times;</button>
        </div>

        <div style="display: flex; gap: 8px; margin-bottom: 14px">
          <button
            class="pill"
            :class="{ active: readerMode === 'login' }"
            @click="readerMode = 'login'"
          >
            Đã có thẻ
          </button>
          <button
            class="pill"
            :class="{ active: readerMode === 'register' }"
            @click="readerMode = 'register'"
          >
            Đăng ký thẻ mới
          </button>
        </div>

        <form v-if="readerMode === 'login'" class="form-grid" @submit.prevent="handleReaderLogin">
          <div>
            <label class="field-label">Mã độc giả (VD: DG001)</label>
            <input v-model="readerLoginForm.MaDocGia" type="text" class="input" required />
          </div>
          <div>
            <label class="field-label">Số điện thoại (VD: 0918123456)</label>
            <input v-model="readerLoginForm.DienThoai" type="text" class="input" required />
          </div>
          <button type="submit" class="btn btn-primary" style="margin-top: 6px">Đăng nhập</button>
        </form>

        <form v-else class="form-grid" @submit.prevent="handleReaderRegister">
          <div class="form-row-2">
            <div>
              <label class="field-label">Họ lót</label>
              <input v-model="readerRegForm.HoLot" type="text" class="input" required />
            </div>
            <div>
              <label class="field-label">Tên</label>
              <input v-model="readerRegForm.Ten" type="text" class="input" required />
            </div>
          </div>
          <div class="form-row-2">
            <div>
              <label class="field-label">Ngày sinh</label>
              <input v-model="readerRegForm.NgaySinh" type="date" class="input" />
            </div>
            <div>
              <label class="field-label">Phái</label>
              <select v-model="readerRegForm.Phai" class="input">
                <option value="Nam">Nam</option>
                <option value="Nữ">Nữ</option>
              </select>
            </div>
          </div>
          <div>
            <label class="field-label">Số điện thoại</label>
            <input v-model="readerRegForm.DienThoai" type="text" class="input" required />
          </div>
          <div>
            <label class="field-label">Địa chỉ</label>
            <input v-model="readerRegForm.DiaChi" type="text" class="input" />
          </div>
          <button type="submit" class="btn btn-primary" style="margin-top: 6px">Tạo thẻ độc giả</button>
        </form>
      </div>
    </div>

    <div v-if="isHistoryOpen" class="modal-backdrop" @click.self="isHistoryOpen = false">
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">Lịch sử mượn trả (TheoDoiMuonSach)</div>
          <button class="close-btn" @click="isHistoryOpen = false">&times;</button>
        </div>

        <div style="display: flex; gap: 8px; margin-bottom: 12px">
          <input
            v-model="historyMaDocGia"
            type="text"
            class="input input-sm"
            placeholder="Nhập mã độc giả (VD: DG001)"
          />
          <button class="btn btn-primary btn-sm" @click="loadHistory">Tra cứu</button>
        </div>

        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã ĐG</th>
                <th>Mã Sách</th>
                <th>Tên Sách</th>
                <th>Ngày Mượn</th>
                <th>Ngày Trả</th>
                <th>Trạng Thái</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="historyRecords.length === 0">
                <td colspan="6" style="text-align: center; color: var(--muted); padding: 20px">
                  Không có dữ liệu mượn sách cho mã độc giả này.
                </td>
              </tr>
              <tr v-for="rec in historyRecords" :key="rec._id">
                <td class="mono" style="font-weight: 700">{{ rec.MaDocGia }}</td>
                <td class="mono" style="color: var(--primary); font-weight: 700">{{ rec.MaSach }}</td>
                <td>{{ getBookTitle(rec.MaSach) }}</td>
                <td>{{ formatDate(rec.NgayMuon) }}</td>
                <td>{{ formatDate(rec.NgayTra) }}</td>
                <td>
                  <span
                    class="badge"
                    :class="rec.TrangThai === 'Đã trả' ? 'badge-success' : 'badge-warning'"
                  >
                    {{ rec.TrangThai }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <footer class="footer">
      <div class="container footer-inner">
        <div>Trạm sách · Hệ thống quản lý mượn sách (Vue.js + Node.js + Express.js + MongoDB)</div>
        <div style="display: flex; gap: 12px">
          <router-link to="/">Trang độc giả</router-link>
          <span>·</span>
          <router-link to="/admin" style="color: var(--primary); font-weight: 600">
            Cổng thủ thư
          </router-link>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { api } from '../services/api.js';

const books = ref([]);
const publishers = ref([]);
const loading = ref(true);
const searchQuery = ref('');
const selectedNXB = ref('');
const onlyAvailable = ref(false);
const sortBy = ref('newest');
const selectedBook = ref(null);
const isCartOpen = ref(false);
const isHistoryOpen = ref(false);
const isReaderModalOpen = ref(false);
const readerMode = ref('login');
const submittingBorrow = ref(false);
const failedImages = ref({});
const borrowCart = ref([]);
const historyRecords = ref([]);
const historyMaDocGia = ref('DG001');
const toast = ref({ message: '', type: 'success' });

const savedReader = JSON.parse(localStorage.getItem('docgia') || 'null');
const currentReader = ref(
  savedReader || {
    MaDocGia: 'DG001',
    HoLot: 'Nguyễn Văn',
    Ten: 'An',
    DienThoai: '0918123456',
    Phai: 'Nam',
    DiaChi: 'Xuân Khánh, Ninh Kiều, Cần Thơ'
  }
);

const borrowForm = ref({
  MaDocGia: currentReader.value.MaDocGia,
  HoLot: currentReader.value.HoLot,
  Ten: currentReader.value.Ten,
  DienThoai: currentReader.value.DienThoai,
  Phai: currentReader.value.Phai || 'Nam',
  DiaChi: currentReader.value.DiaChi || '',
  NgayMuon: new Date().toISOString().split('T')[0],
  NgayTra: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
});

const readerLoginForm = ref({ MaDocGia: 'DG001', DienThoai: '0918123456' });
const readerRegForm = ref({
  HoLot: '',
  Ten: '',
  NgaySinh: '2003-01-01',
  Phai: 'Nam',
  DienThoai: '',
  DiaChi: ''
});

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

const filteredBooks = computed(() => {
  const q = searchQuery.value.toLowerCase().trim();
  const list = books.value.filter((b) => {
    const matchQ =
      !q ||
      b.TenSach.toLowerCase().includes(q) ||
      b.TacGia.toLowerCase().includes(q) ||
      b.MaSach.toLowerCase().includes(q) ||
      getNXBName(b.MaNXB).toLowerCase().includes(q);
    const matchNXB = !selectedNXB.value || b.MaNXB === selectedNXB.value;
    const matchStock = !onlyAvailable.value || b.SoQuyen > 0;
    return matchQ && matchNXB && matchStock;
  });

  if (sortBy.value === 'newest') {
    list.sort((a, b) => b.NamXuatBan - a.NamXuatBan);
  } else if (sortBy.value === 'priceAsc') {
    list.sort((a, b) => a.DonGia - b.DonGia);
  } else if (sortBy.value === 'priceDesc') {
    list.sort((a, b) => b.DonGia - a.DonGia);
  }
  return list;
});

const totalDeposit = computed(() =>
  borrowCart.value.reduce((sum, item) => sum + Number(item.DonGia || 0), 0)
);

function resetFilters() {
  searchQuery.value = '';
  selectedNXB.value = '';
  onlyAvailable.value = false;
  sortBy.value = 'newest';
}

function addToCart(book) {
  if (book.SoQuyen <= 0) {
    showToast('Sách này hiện đã hết trong kho', 'error');
    return;
  }
  if (borrowCart.value.some((b) => b.MaSach === book.MaSach)) {
    showToast('Sách đã có trong phiếu mượn', 'error');
    return;
  }
  if (borrowCart.value.length >= 5) {
    showToast('Tối đa 5 cuốn cho mỗi phiếu mượn', 'error');
    return;
  }
  borrowCart.value.push(book);
  showToast(`Đã thêm "${book.TenSach}"`);
}

function syncBorrowFormWithReader(reader) {
  currentReader.value = reader;
  localStorage.setItem('docgia', JSON.stringify(reader));
  borrowForm.value.MaDocGia = reader.MaDocGia;
  borrowForm.value.HoLot = reader.HoLot;
  borrowForm.value.Ten = reader.Ten;
  borrowForm.value.DienThoai = reader.DienThoai;
  borrowForm.value.Phai = reader.Phai || 'Nam';
  borrowForm.value.DiaChi = reader.DiaChi || '';
  historyMaDocGia.value = reader.MaDocGia;
}

function openReaderModal() {
  isReaderModalOpen.value = true;
}

async function handleReaderLogin() {
  try {
    const res = await api.readerLogin(readerLoginForm.value);
    syncBorrowFormWithReader(res.docGia);
    isReaderModalOpen.value = false;
    showToast(`Xin chào ${res.docGia.HoLot} ${res.docGia.Ten}`);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function handleReaderRegister() {
  try {
    const res = await api.readerRegister(readerRegForm.value);
    syncBorrowFormWithReader(res.docGia);
    isReaderModalOpen.value = false;
    showToast(`Đã tạo thẻ ${res.docGia.MaDocGia}`);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function submitBorrowOrder() {
  if (borrowCart.value.length === 0) return;
  submittingBorrow.value = true;
  try {
    const payload = {
      MaDocGia: borrowForm.value.MaDocGia,
      MaSachList: borrowCart.value.map((b) => b.MaSach),
      NgayMuon: borrowForm.value.NgayMuon,
      NgayTra: borrowForm.value.NgayTra,
      docGiaInfo: {
        HoLot: borrowForm.value.HoLot,
        Ten: borrowForm.value.Ten,
        DienThoai: borrowForm.value.DienThoai,
        Phai: borrowForm.value.Phai,
        DiaChi: borrowForm.value.DiaChi
      }
    };
    const res = await api.createBorrow(payload);
    borrowCart.value = [];
    isCartOpen.value = false;
    showToast(res.message || 'Đăng ký mượn thành công');
    await fetchData();
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    submittingBorrow.value = false;
  }
}

async function loadHistory() {
  try {
    historyRecords.value = await api.getBorrows(historyMaDocGia.value.trim());
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function openHistoryModal() {
  historyMaDocGia.value = borrowForm.value.MaDocGia;
  isHistoryOpen.value = true;
  await loadHistory();
}

async function fetchData() {
  loading.value = true;
  try {
    const [bookData, pubData] = await Promise.all([api.getBooks(), api.getPublishers()]);
    books.value = bookData;
    publishers.value = pubData;
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loading.value = false;
  }
}

onMounted(fetchData);
</script>
