<template>
  <div v-if="show" class="modal-backdrop" @click.self="$emit('close')">
    <div class="modal-card modal-sm">
      <div class="modal-header">
        <div class="modal-title">QR Chuyển Khoản Tiền Phạt</div>
        <button class="close-btn" @click="$emit('close')">&times;</button>
      </div>

      <div style="text-align: center">
        <div
          style="display: inline-block; padding: 12px; background: #ffffff; border: 1px solid var(--border); border-radius: 10px; margin-bottom: 12px"
        >
          <svg
            :viewBox="`0 0 ${size} ${size}`"
            width="176"
            height="176"
            xmlns="http://www.w3.org/2000/svg"
            shape-rendering="crispEdges"
          >
            <rect :width="size" :height="size" fill="#ffffff" />
            <rect
              v-for="(cell, idx) in cells"
              :key="idx"
              :x="cell.x"
              :y="cell.y"
              width="1"
              height="1"
              fill="#0f172a"
            />
          </svg>
        </div>

        <div style="font-size: 12px; color: var(--muted); margin-bottom: 10px">
          Mã QR chuyển khoản tượng trưng (10.000đ/ngày/sách tính từ ngày quá hạn thứ 7)
        </div>
      </div>

      <div class="info-box">
        <div><strong>Ngân hàng:</strong> Vietcombank (Demo)</div>
        <div><strong>Số tài khoản:</strong> <span class="mono">1029384756</span></div>
        <div><strong>Chủ tài khoản:</strong> THU VIEN TRAM SACH</div>
        <div>
          <strong>Số tiền phạt:</strong>
          <span class="mono" style="color: var(--danger); font-weight: 700">
            {{ formatMoney(amount) }}
          </span>
        </div>
        <div>
          <strong>Nội dung CK:</strong>
          <span class="mono" style="font-weight: 700">PHAT QUAHAN {{ maDocGia }}</span>
        </div>
      </div>

      <div v-if="overdueBooks && overdueBooks.length > 0" style="font-size: 12px; margin-bottom: 12px">
        <div style="font-weight: 600; margin-bottom: 4px">Chi tiết sách quá hạn:</div>
        <ul style="padding-left: 16px; color: var(--muted); display: grid; gap: 3px">
          <li v-for="(item, idx) in overdueBooks" :key="idx">
            {{ item.TenSach || item.MaSach }} · Quá hạn {{ item.SoNgayQuaHan }} ngày ({{ formatMoney(item.TienPhat) }})
          </li>
        </ul>
      </div>

      <button class="btn btn-primary" style="width: 100%" @click="$emit('close')">
        Đóng
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  show: { type: Boolean, default: false },
  amount: { type: Number, default: 0 },
  maDocGia: { type: String, default: '' },
  overdueBooks: { type: Array, default: () => [] }
});

defineEmits(['close']);

const size = 21;

function isFinder(x, y, ox, oy) {
  const dx = x - ox;
  const dy = y - oy;
  if (dx < 0 || dx > 6 || dy < 0 || dy > 6) return false;
  if (dx === 0 || dx === 6 || dy === 0 || dy === 6) return true;
  if (dx >= 2 && dx <= 4 && dy >= 2 && dy <= 4) return true;
  return false;
}

function isInFinderZone(x, y) {
  return (x < 8 && y < 8) || (x >= size - 8 && y < 8) || (x < 8 && y >= size - 8);
}

const cells = computed(() => {
  const seedStr = `PHAT-${props.maDocGia}-${props.amount}-TRAMSACH`;
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }

  const list = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (isFinder(x, y, 0, 0) || isFinder(x, y, size - 7, 0) || isFinder(x, y, 0, size - 7)) {
        list.push({ x, y });
      } else if (!isInFinderZone(x, y)) {
        const h = Math.imul(seed ^ (x * 73856093) ^ (y * 19349663), 2654435761) >>> 0;
        if (h % 2 === 0) {
          list.push({ x, y });
        }
      }
    }
  }
  return list;
});

function formatMoney(val) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(val || 0);
}
</script>
