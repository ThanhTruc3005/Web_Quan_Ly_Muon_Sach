<template>
  <div class="page-shell">
    <header class="header">
      <div class="container header-inner">
        <router-link to="/" class="brand">
          <div class="brand-mark">TS</div>
          <div>
            <div class="brand-title">Trạm <span>sách</span></div>
            <div class="brand-sub">Đăng Ký Thẻ Độc Giả</div>
          </div>
        </router-link>

        <div class="actions">
          <router-link to="/" class="btn btn-outline btn-sm">Trang chủ</router-link>
          <router-link to="/login" class="btn btn-primary btn-sm">Đăng nhập</router-link>
        </div>
      </div>
    </header>

    <main class="main-content">
      <div class="container">
        <div class="login-box" style="max-width: 480px">
          <h1 style="font-size: 20px; margin-bottom: 6px">Đăng ký tài khoản Độc giả</h1>
          <p style="font-size: 13px; color: var(--muted); margin-bottom: 16px">
            Hệ thống sẽ cấp Mã Độc Giả tự động để bạn mượn sách tại Trạm sách
          </p>

          <div
            v-if="errorMsg"
            class="badge badge-danger"
            style="display: block; padding: 8px 10px; margin-bottom: 12px; font-size: 12px"
          >
            {{ errorMsg }}
          </div>

          <form class="form-grid" @submit.prevent="submitRegister">
            <div class="form-row-2">
              <div>
                <label class="field-label">Họ lót*</label>
                <input v-model="form.HoLot" type="text" class="input" placeholder="Nguyễn Văn" required />
              </div>
              <div>
                <label class="field-label">Tên*</label>
                <input v-model="form.Ten" type="text" class="input" placeholder="An" required />
              </div>
            </div>

            <div class="form-row-2">
              <div>
                <label class="field-label">Ngày sinh</label>
                <input v-model="form.NgaySinh" type="date" class="input" />
              </div>
              <div>
                <label class="field-label">Phái</label>
                <select v-model="form.Phai" class="input">
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                </select>
              </div>
            </div>

            <div>
              <label class="field-label">Số điện thoại*</label>
              <input v-model="form.DienThoai" type="text" class="input" placeholder="09xxxxxxxx" required />
            </div>

            <div>
              <label class="field-label">Địa chỉ</label>
              <input v-model="form.DiaChi" type="text" class="input" placeholder="Quận/Huyện, Tỉnh/TP" />
            </div>

            <div class="form-row-2">
              <div>
                <label class="field-label">Mật khẩu*</label>
                <input v-model="form.Password" type="password" class="input" minlength="4" required />
              </div>
              <div>
                <label class="field-label">Nhập lại mật khẩu*</label>
                <input v-model="confirmPassword" type="password" class="input" minlength="4" required />
              </div>
            </div>

            <button type="submit" class="btn btn-primary" :disabled="loading" style="margin-top: 6px">
              {{ loading ? 'Đang tạo tài khoản...' : 'Đăng ký ngay' }}
            </button>

            <div style="text-align: center; font-size: 13px; color: var(--muted); margin-top: 6px">
              Đã có tài khoản?
              <router-link to="/login" style="color: var(--primary); font-weight: 600">
                Đăng nhập tại đây
              </router-link>
            </div>
          </form>
        </div>
      </div>
    </main>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { api } from '../services/api.js';

const router = useRouter();
const loading = ref(false);
const errorMsg = ref('');
const confirmPassword = ref('');

const form = ref({
  HoLot: '',
  Ten: '',
  NgaySinh: '2004-01-01',
  Phai: 'Nam',
  DienThoai: '',
  DiaChi: '',
  Password: ''
});

async function submitRegister() {
  errorMsg.value = '';
  if (form.value.Password !== confirmPassword.value) {
    errorMsg.value = 'Mật khẩu nhập lại không khớp';
    return;
  }
  loading.value = true;
  try {
    const res = await api.readerRegister(form.value);
    localStorage.setItem('reader_token', res.token);
    localStorage.setItem('docgia', JSON.stringify(res.docGia));
    router.push('/');
  } catch (err) {
    errorMsg.value = err.message;
  } finally {
    loading.value = false;
  }
}
</script>
