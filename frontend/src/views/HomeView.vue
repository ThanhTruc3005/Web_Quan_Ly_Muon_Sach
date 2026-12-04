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
          <template v-if="currentReader">
            <span style="font-size: 13px; font-weight: 600">
              {{ currentReader.HoLot }} {{ currentReader.Ten }}
              <span class="mono" style="color: var(--muted); font-size: 12px">
                ({{ currentReader.MaDocGia }})
              </span>
            </span>

            <button class="btn btn-ghost btn-sm" @click="openHistoryModal">
              <span>Lịch sử mượn</span>
              <span
                v-if="overdueWarnings.length > 0"
                class="badge badge-danger"
                style="margin-left: 4px"
              >
                {{ overdueWarnings.length }} quá hạn
              </span>
            </button>

            <button class="btn btn-outline btn-sm" @click="logoutReader">
              Đăng xuất
            </button>
          </template>

          <template v-else>
            <router-link to="/login" class="btn btn-outline btn-sm">Đăng nhập</router-link>
            <router-link to="/register" class="btn btn-ghost btn-sm">Đăng ký</router-link>
          </template>

          <button class="btn btn-primary btn-sm" @click="isCartOpen = true">
            <span>Phiếu mượn</span>
            <span class="count-pill">{{ borrowCart.length }}</span>
          </button>
        </div>
      </div>
    </header>

    <div class="filter-bar">
      <div class="container filter-inner">
        <div class="pill-list">
          <button
            class="pill"
            :class="{ active: selectedCategory === '' }"
            @click="selectedCategory = ''"
          >
            Tất cả ({{ books.length }})
          </button>
          <button
            v-for="cat in categories"
            :key="cat.name"
            class="pill"
            :class="{ active: selectedCategory === cat.name }"
            @click="selectedCategory = cat.name"
          >
            {{ cat.name }} ({{ cat.count }})
          </button>
        </div>

        <div class="filter-controls">
          <select v-model="selectedNXB" class="input input-sm" style="width: auto; max-width: 170px">
            <option value="">Tất cả NXB</option>
            <option v-for="nxb in publishers" :key="nxb.MaNXB" :value="nxb.MaNXB">
              {{ nxb.TenNXB }}
            </option>
          </select>

          <label class="checkbox-label">
            <input v-model="onlyAvailable" type="checkbox" />
            <span>Còn sách</span>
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
        <div
          v-if="currentReader?.BiKhoa"
          style="background: var(--danger-soft); border: 1px solid #fecaca; border-radius: 10px; padding: 14px 16px; margin-bottom: 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px"
        >
          <div>
            <div style="font-weight: 700; color: var(--danger); font-size: 14px">
              Tài khoản {{ currentReader.MaDocGia }} đã bị khóa
            </div>
            <div style="font-size: 13px; color: var(--text); margin-top: 2px">
              {{ currentReader.LyDoKhoa || 'Liên hệ quản trị viên để được mở khóa.' }}
            </div>
            <div v-if="totalFine > 0" style="font-size: 13px; color: var(--danger); font-weight: 700; margin-top: 4px">
              Tổng tiền phạt quá hạn (10.000đ/ngày/sách): {{ formatMoney(totalFine) }}
            </div>
          </div>
          <button
            v-if="totalFine > 0"
            class="btn btn-primary btn-sm"
            @click="showQrModal = true"
          >
            Mở QR chuyển khoản phạt
          </button>
        </div>

        <div
          v-if="overdueWarnings.length > 0"
          style="background: var(--danger-soft); border: 1px solid #fecaca; border-radius: 10px; padding: 12px 16px; margin-bottom: 16px"
        >
          <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 6px">
            <div style="font-weight: 700; color: var(--danger); font-size: 14px">
              Cảnh báo quá hạn trả sách ({{ overdueWarnings.length }} cuốn) · Không thể mượn thêm sách mới
            </div>
            <button
              v-if="totalFine > 0 && !currentReader?.BiKhoa"
              class="btn btn-primary btn-sm"
              @click="showQrModal = true"
            >
              Mở QR chuyển khoản phạt ({{ formatMoney(totalFine) }})
            </button>
          </div>
          <ul style="padding-left: 18px; font-size: 13px; color: var(--text); display: grid; gap: 4px">
            <li v-for="w in overdueWarnings" :key="w._id">
              {{ w.NoiDungCanhBao || `Sách ${getBookTitle(w.MaSach)} (${w.MaSach}) đã quá hạn trả ${w.SoNgayQuaHan} ngày (hạn: ${formatDate(w.NgayTra)}).` }}
            </li>
          </ul>
        </div>

        <div class="status-row">
          <div>
            Hiển thị <strong>{{ filteredBooks.length }}</strong> đầu sách
            <span v-if="selectedCategory"> · Chủ đề: <strong>{{ selectedCategory }}</strong></span>
            <span v-if="searchQuery"> với từ khóa "{{ searchQuery }}"</span>
            <span v-if="selectedNXB"> · NXB: {{ getNXBName(selectedNXB) }}</span>
          </div>
          <button
            v-if="searchQuery || selectedCategory || selectedNXB || onlyAvailable"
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
                <div style="font-size: 11px; color: var(--primary); font-weight: 600; margin-bottom: 3px">
                  {{ book.ChuDe || 'Tổng hợp' }}
                </div>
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
              <div><strong>Chủ đề:</strong> {{ selectedBook.ChuDe || 'Tổng hợp' }}</div>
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
            <template v-if="currentReader">
              <div style="display: flex; justify-content: space-between; align-items: center">
                <strong style="font-size: 13px">Thông tin độc giả mượn</strong>
                <span class="badge" :class="activeBorrowCount >= 5 ? 'badge-danger' : 'badge-success'">
                  Đang mượn: {{ activeBorrowCount }} / 5 quyển
                </span>
              </div>
              <div class="info-box" style="margin: 0">
                <div><strong>Mã ĐG:</strong> <span class="mono">{{ currentReader.MaDocGia }}</span></div>
                <div><strong>Họ tên:</strong> {{ currentReader.HoLot }} {{ currentReader.Ten }}</div>
                <div><strong>Điện thoại:</strong> {{ currentReader.DienThoai }}</div>
                <div><strong>Địa chỉ:</strong> {{ currentReader.DiaChi }}</div>
              </div>

              <div
                v-if="currentReader.BiKhoa || overdueWarnings.length > 0"
                class="badge badge-danger"
                style="padding: 8px 10px; font-size: 12px"
              >
                {{
                  currentReader.BiKhoa
                    ? 'Tài khoản đang bị khóa, không thể mượn sách.'
                    : 'Bạn đang có sách quá hạn trả, không thể mượn thêm.'
                }}
              </div>

              <div class="form-row-2" style="background: var(--warning-soft); padding: 10px; border-radius: 8px">
                <div>
                  <label class="field-label">Ngày mượn</label>
                  <input
                    v-model="borrowDates.NgayMuon"
                    type="date"
                    :min="minBorrowDate"
                    :max="maxBorrowDate"
                    class="input input-sm"
                  />
                </div>
                <div>
                  <label class="field-label">Ngày hẹn trả</label>
                  <input
                    v-model="borrowDates.NgayTra"
                    type="date"
                    :min="borrowDates.NgayMuon"
                    :max="maxReturnDate"
                    class="input input-sm"
                  />
                </div>
              </div>
            </template>

            <div v-else class="empty-state" style="padding: 20px 14px">
              <div style="font-weight: 600; color: var(--text); margin-bottom: 6px">
                Vui lòng đăng nhập tài khoản Độc giả
              </div>
              <p style="font-size: 12px; margin-bottom: 12px">
                Bạn cần đăng nhập hoặc đăng ký thẻ mới để gửi phiếu mượn sách.
              </p>
              <div style="display: flex; gap: 8px; justify-content: center">
                <router-link to="/login" class="btn btn-primary btn-sm">Đăng nhập</router-link>
                <router-link to="/register" class="btn btn-outline btn-sm">Đăng ký thẻ</router-link>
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
            :disabled="!currentReader || currentReader.BiKhoa || overdueWarnings.length > 0 || borrowCart.length === 0 || submittingBorrow"
            @click="submitBorrowOrder"
          >
            {{ submittingBorrow ? 'Đang gửi phiếu...' : 'Xác nhận mượn sách' }}
          </button>
        </div>
      </div>
    </div>

    <div v-if="isHistoryOpen" class="modal-backdrop" @click.self="isHistoryOpen = false">
      <div class="modal-card">
        <div class="modal-header">
          <div class="modal-title">Lịch sử mượn trả ({{ currentReader?.MaDocGia }})</div>
          <button class="close-btn" @click="isHistoryOpen = false">&times;</button>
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
                  Bạn chưa có lượt mượn sách nào.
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
                    style="font-size: 11px; color: var(--danger); margin-top: 4px"
                  >
                    {{ rec.NoiDungCanhBao }}
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <QrPaymentModal
      :show="showQrModal"
      :amount="totalFine"
      :ma-doc-gia="currentReader?.MaDocGia || ''"
      :overdue-books="overdueFineBooks"
      @close="showQrModal = false"
    />

    <footer class="footer">
      <div class="container footer-inner">
        <div>Trạm sách · Hệ thống quản lý mượn sách</div>
        <div style="display: flex; gap: 12px">
          <router-link to="/">Trang độc giả</router-link>
          <span>·</span>
          <router-link to="/login">Đăng nhập / Đăng ký</router-link>
          <span>·</span>
          <router-link to="/admin" style="color: var(--primary); font-weight: 600">
            Cổng Admin
          </router-link>
        </div>
      </div>
    </footer>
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

const books = ref([]);
const publishers = ref([]);
const loading = ref(true);
const searchQuery = ref('');
const selectedCategory = ref('');
const selectedNXB = ref('');
const onlyAvailable = ref(false);
const sortBy = ref('newest');
const selectedBook = ref(null);
const isCartOpen = ref(false);
const isHistoryOpen = ref(false);
const submittingBorrow = ref(false);
const failedImages = ref({});
const borrowCart = ref([]);
const myBorrows = ref([]);
const historyRecords = ref([]);
const showQrModal = ref(false);
const toast = ref({ message: '', type: 'success' });

const currentReader = ref(JSON.parse(localStorage.getItem('docgia') || 'null'));

const minBorrowDate = toLocalYMD(new Date());
const maxBorrowDate = addDaysYMD(minBorrowDate, 7);

const borrowDates = ref({
  NgayMuon: minBorrowDate,
  NgayTra: addDaysYMD(minBorrowDate, 14)
});

const maxReturnDate = computed(() =>
  borrowDates.value.NgayMuon ? addDaysYMD(borrowDates.value.NgayMuon, 14) : ''
);

watch(
  () => borrowDates.value.NgayMuon,
  (newDate) => {
    if (newDate && /^\d{4}-\d{2}-\d{2}$/.test(newDate)) {
      borrowDates.value.NgayTra = addDaysYMD(newDate, 14);
    }
  }
);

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

const categories = computed(() => {
  const order = [
    'Kinh doanh & Khởi nghiệp',
    'Công nghệ & Lập trình',
    'Kỹ năng & Phát triển',
    'Tổng hợp'
  ];
  const counts = new Map();
  for (const b of books.value) {
    const name = b.ChuDe || 'Tổng hợp';
    counts.set(name, (counts.get(name) || 0) + 1);
  }
  const result = [];
  for (const name of order) {
    if (counts.has(name)) {
      result.push({ name, count: counts.get(name) });
      counts.delete(name);
    }
  }
  for (const [name, count] of counts.entries()) {
    result.push({ name, count });
  }
  return result;
});

const filteredBooks = computed(() => {
  const q = searchQuery.value.toLowerCase().trim();
  const list = books.value.filter((b) => {
    const cat = b.ChuDe || 'Tổng hợp';
    const matchQ =
      !q ||
      b.TenSach.toLowerCase().includes(q) ||
      b.TacGia.toLowerCase().includes(q) ||
      b.MaSach.toLowerCase().includes(q) ||
      cat.toLowerCase().includes(q) ||
      getNXBName(b.MaNXB).toLowerCase().includes(q);
    const matchCategory = !selectedCategory.value || cat === selectedCategory.value;
    const matchNXB = !selectedNXB.value || b.MaNXB === selectedNXB.value;
    const matchStock = !onlyAvailable.value || b.SoQuyen > 0;
    return matchQ && matchCategory && matchNXB && matchStock;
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

const activeBorrowCount = computed(
  () => myBorrows.value.filter((r) => r.TrangThai === 'Đang mượn').length
);

const overdueWarnings = computed(() =>
  myBorrows.value.filter(
    (r) => r.TrangThai === 'Đang mượn' && (r.SoNgayQuaHan >= 1 || r.CanhBaoQuaHan)
  )
);

const overdueFineBooks = computed(() =>
  overdueWarnings.value
    .filter((r) => (r.TienPhat || 0) > 0)
    .map((r) => ({ ...r, TenSach: getBookTitle(r.MaSach) }))
);

const totalFine = computed(() =>
  overdueWarnings.value.reduce((sum, r) => sum + Number(r.TienPhat || 0), 0)
);

function resetFilters() {
  searchQuery.value = '';
  selectedCategory.value = '';
  selectedNXB.value = '';
  onlyAvailable.value = false;
  sortBy.value = 'newest';
}

function addToCart(book) {
  if (currentReader.value?.BiKhoa) {
    showToast('Tài khoản của bạn đang bị khóa, không thể mượn sách', 'error');
    return;
  }
  if (overdueWarnings.value.length > 0) {
    showToast('Bạn đang có sách quá hạn trả, không thể mượn thêm', 'error');
    return;
  }
  if (book.SoQuyen <= 0) {
    showToast('Sách này hiện đã hết trong kho', 'error');
    return;
  }
  if (borrowCart.value.some((b) => b.MaSach === book.MaSach)) {
    showToast('Sách đã có trong phiếu mượn', 'error');
    return;
  }
  if (activeBorrowCount.value + borrowCart.value.length >= 5) {
    showToast(`Chỉ được mượn tối đa 5 quyển (đang mượn ${activeBorrowCount.value} quyển)`, 'error');
    return;
  }
  borrowCart.value.push(book);
  showToast(`Đã thêm "${book.TenSach}"`);
}

function logoutReader() {
  localStorage.removeItem('reader_token');
  localStorage.removeItem('docgia');
  currentReader.value = null;
  myBorrows.value = [];
  showToast('Đã đăng xuất');
}

async function submitBorrowOrder() {
  if (!currentReader.value || borrowCart.value.length === 0) return;
  if (borrowDates.value.NgayMuon < minBorrowDate || borrowDates.value.NgayMuon > maxBorrowDate) {
    showToast('Ngày mượn phải từ hôm nay đến tối đa 7 ngày tới', 'error');
    return;
  }
  if (borrowDates.value.NgayTra < borrowDates.value.NgayMuon || borrowDates.value.NgayTra > maxReturnDate.value) {
    showToast('Ngày trả tối đa 14 ngày tính từ ngày mượn', 'error');
    return;
  }
  submittingBorrow.value = true;
  try {
    const payload = {
      MaDocGia: currentReader.value.MaDocGia,
      MaSachList: borrowCart.value.map((b) => b.MaSach),
      NgayMuon: borrowDates.value.NgayMuon,
      NgayTra: borrowDates.value.NgayTra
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

async function openHistoryModal() {
  if (!currentReader.value) return;
  isHistoryOpen.value = true;
  try {
    historyRecords.value = await api.getBorrows(currentReader.value.MaDocGia);
  } catch (err) {
    showToast(err.message, 'error');
  }
}

async function fetchData() {
  loading.value = true;
  try {
    const readerToken = localStorage.getItem('reader_token');
    const requests = [api.getBooks(), api.getPublishers()];
    if (currentReader.value) {
      requests.push(api.getBorrows(currentReader.value.MaDocGia));
    }
    const [bookData, pubData, readerBorrows] = await Promise.all(requests);
    books.value = bookData;
    publishers.value = pubData;
    if (readerBorrows) {
      myBorrows.value = readerBorrows;
    }
    if (readerToken && currentReader.value) {
      const me = await api.getMe(readerToken).catch(() => null);
      if (me && me.user) {
        currentReader.value = me.user;
        localStorage.setItem('docgia', JSON.stringify(me.user));
      }
    }
  } catch (err) {
    showToast(err.message, 'error');
  } finally {
    loading.value = false;
  }
}

onMounted(fetchData);
</script>
