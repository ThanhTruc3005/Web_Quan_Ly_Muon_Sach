<template>
  <div class="page-shell">
    <header class="header">
      <div class="container header-inner">
        <router-link to="/" class="brand">
          <div class="brand-mark">TS</div>
          <div>
            <div class="brand-title">Trạm <span>sách</span></div>
            <div class="brand-sub">Đăng Nhập Hệ Thống</div>
          </div>
        </router-link>

        <div class="actions">
          <router-link to="/" class="btn btn-outline btn-sm">Trang chủ</router-link>
          <router-link to="/register" class="btn btn-primary btn-sm">Đăng ký</router-link>
        </div>
      </div>
    </header>

    <main class="main-content">
      <div class="container">
        <div class="login-box">
          <h1 style="font-size: 20px; margin-bottom: 6px">Đăng nhập Trạm sách</h1>
          <p style="font-size: 13px; color: var(--muted); margin-bottom: 16px">
            Chọn vai trò để đăng nhập vào hệ thống
          </p>

          <div style="display: flex; gap: 8px; margin-bottom: 16px">
            <button
              type="button"
              class="pill"
              style="flex: 1; padding: 8px"
              :class="{ active: mode === 'reader' }"
              @click="mode = 'reader'; errorMsg = ''"
            >
              Độc giả
            </button>
            <button
              type="button"
              class="pill"
              style="flex: 1; padding: 8px"
              :class="{ active: mode === 'admin' }"
              @click="mode = 'admin'; errorMsg = ''"
            >
              Admin
            </button>
          </div>

          <div
            v-if="errorMsg"
            class="badge badge-danger"
            style="display: block; padding: 8px 10px; margin-bottom: 12px; font-size: 12px"
          >
            <div>{{ errorMsg }}</div>
            <div v-if="lockedInfo && lockedInfo.totalFine > 0" style="margin-top: 8px">
              <div>
                Tổng tiền phạt:
                <strong class="mono">{{ formatMoney(lockedInfo.totalFine) }}</strong>
              </div>
              <button
                type="button"
                class="btn btn-primary btn-sm"
                style="margin-top: 6px"
                @click="showQrModal = true"
              >
                Mở QR chuyển khoản tiền phạt
              </button>
            </div>
          </div>

          <form v-if="mode === 'reader'" class="form-grid" @submit.prevent="submitReaderLogin">
            <div>
              <label class="field-label">Mã độc giả hoặc Số điện thoại</label>
              <input
                v-model="readerForm.identifier"
                type="text"
                class="input"
                placeholder="VD: DG001 hoặc 0918123456"
                required
              />
            </div>

            <div>
              <label class="field-label">Mật khẩu</label>
              <input
                v-model="readerForm.Password"
                type="password"
                class="input"
                placeholder="Nhập mật khẩu"
                required
              />
            </div>

            <div class="info-box" style="margin: 4px 0; font-size: 12px">
              <div><strong>Tài khoản mẫu (MK: 123456):</strong></div>
              <div class="mono">DG001 (0918123456) · DG002 (0987654321) · DG003 (0933221100)</div>
            </div>

            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? 'Đang đăng nhập...' : 'Đăng nhập' }}
            </button>

            <div style="text-align: center; font-size: 13px; color: var(--muted); margin-top: 6px">
              Chưa có tài khoản?
              <router-link to="/register" style="color: var(--primary); font-weight: 600">
                Đăng ký thẻ độc giả
              </router-link>
            </div>
          </form>

          <form v-else class="form-grid" @submit.prevent="submitAdminLogin">
            <div>
              <label class="field-label">Mã nhân viên (MSNV)</label>
              <input
                v-model="adminForm.MSNV"
                type="text"
                class="input"
                placeholder="VD: NV001"
                required
              />
            </div>

            <div>
              <label class="field-label">Mật khẩu</label>
              <input
                v-model="adminForm.Password"
                type="password"
                class="input"
                placeholder="Nhập mật khẩu"
                required
              />
            </div>

            <div class="info-box" style="margin: 4px 0; font-size: 12px">
              <div><strong>Tài khoản Admin:</strong> <span class="mono">NV001</span> / <span class="mono">123456</span></div>
            </div>

            <button type="submit" class="btn btn-primary" :disabled="loading">
              {{ loading ? 'Đang đăng nhập...' : 'Đăng nhập Admin' }}
            </button>
          </form>
        </div>
      </div>
    </main>

    <QrPaymentModal
      :show="showQrModal"
      :amount="lockedInfo?.totalFine || 0"
      :ma-doc-gia="lockedInfo?.docGia?.MaDocGia || ''"
      :overdue-books="lockedInfo?.overdueBooks || []"
      @close="showQrModal = false"
    />
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../services/api.js';
import QrPaymentModal from '../components/QrPaymentModal.vue';

const router = useRouter();
const mode = ref('reader');
const loading = ref(false);
const errorMsg = ref('');
const lockedInfo = ref(null);
const showQrModal = ref(false);

function formatMoney(val) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
}

const readerForm = ref({
  identifier: '',
  Password: ''
});

const adminForm = ref({
  MSNV: '',
  Password: ''
});

async function submitReaderLogin() {
  errorMsg.value = '';
  lockedInfo.value = null;
  loading.value = true;
  try {
    const res = await api.readerLogin(readerForm.value);
    localStorage.setItem('reader_token', res.token);
    localStorage.setItem('docgia', JSON.stringify(res.docGia));
    router.push('/');
  } catch (err) {
    errorMsg.value = err.message;
    if (err.payload && err.payload.locked) {
      lockedInfo.value = err.payload;
    }
  } finally {
    loading.value = false;
  }
}

async function submitAdminLogin() {
  errorMsg.value = '';
  loading.value = true;
  try {
    const res = await api.staffLogin(adminForm.value);
    localStorage.setItem('staff_token', res.token);
    localStorage.setItem('staff_info', JSON.stringify(res.nhanVien));
    router.push('/admin');
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loading.value = false;
  }
}
</script>
