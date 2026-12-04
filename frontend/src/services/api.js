const BASE_URL = '/api';

async function request(path, options = {}) {
  const token = options.token || localStorage.getItem('staff_token');
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || `Lỗi ${res.status}`);
    err.status = res.status;
    err.payload = data;
    throw err;
  }
  return data;
}

export const api = {
  getBooks(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/sach${query ? `?${query}` : ''}`);
  },
  createBook(payload) {
    return request('/sach', { method: 'POST', body: JSON.stringify(payload) });
  },
  updateBook(maSach, payload) {
    return request(`/sach/${encodeURIComponent(maSach)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },
  deleteBook(maSach) {
    return request(`/sach/${encodeURIComponent(maSach)}`, { method: 'DELETE' });
  },
  syncBooks(query = '') {
    return request('/sach/sync', { method: 'POST', body: JSON.stringify({ query }) });
  },

  getPublishers() {
    return request('/nhaxuatban');
  },
  createPublisher(payload) {
    return request('/nhaxuatban', { method: 'POST', body: JSON.stringify(payload) });
  },
  updatePublisher(maNXB, payload) {
    return request(`/nhaxuatban/${encodeURIComponent(maNXB)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },
  deletePublisher(maNXB) {
    return request(`/nhaxuatban/${encodeURIComponent(maNXB)}`, { method: 'DELETE' });
  },

  getReaders() {
    return request('/docgia');
  },
  createReader(payload) {
    return request('/docgia', { method: 'POST', body: JSON.stringify(payload) });
  },
  updateReader(maDocGia, payload) {
    return request(`/docgia/${encodeURIComponent(maDocGia)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },
  toggleLockReader(maDocGia, payload) {
    return request(`/docgia/${encodeURIComponent(maDocGia)}/khoa`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },
  deleteReader(maDocGia) {
    return request(`/docgia/${encodeURIComponent(maDocGia)}`, { method: 'DELETE' });
  },

  getStaffs() {
    return request('/nhanvien');
  },
  createStaff(payload) {
    return request('/nhanvien', { method: 'POST', body: JSON.stringify(payload) });
  },
  updateStaff(msnv, payload) {
    return request(`/nhanvien/${encodeURIComponent(msnv)}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },
  deleteStaff(msnv) {
    return request(`/nhanvien/${encodeURIComponent(msnv)}`, { method: 'DELETE' });
  },

  getBorrows(maDocGia = '') {
    const query = maDocGia ? `?maDocGia=${encodeURIComponent(maDocGia)}` : '';
    return request(`/muonsach${query}`);
  },
  createBorrow(payload) {
    return request('/muonsach', { method: 'POST', body: JSON.stringify(payload) });
  },
  returnBorrow(id) {
    return request(`/muonsach/${encodeURIComponent(id)}/tra`, { method: 'PUT' });
  },
  sendOverdueWarnings() {
    return request('/muonsach/canh-bao-qua-han', { method: 'POST' });
  },
  sendBorrowWarning(id) {
    return request(`/muonsach/${encodeURIComponent(id)}/canh-bao`, { method: 'POST' });
  },
  deleteBorrow(id) {
    return request(`/muonsach/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },

  staffLogin(payload) {
    return request('/auth/nhanvien/login', { method: 'POST', body: JSON.stringify(payload) });
  },
  readerLogin(payload) {
    return request('/auth/docgia/login', { method: 'POST', body: JSON.stringify(payload) });
  },
  readerRegister(payload) {
    return request('/auth/docgia/register', { method: 'POST', body: JSON.stringify(payload) });
  },
  getMe(token) {
    return request('/auth/me', { token });
  }
};
