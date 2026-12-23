import { APP_CONFIG } from '../../core/config.js';

export function renderPaginationPills(container, total, pageSize, currentPage, onSelectPage) {
  container.innerHTML = '';
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const pills = [];

  for (let p = 1; p <= totalPages; p++) {
    const start = (p - 1) * pageSize + 1;
    const end = Math.min(p * pageSize, total);
    const btn = document.createElement('button');
    btn.className = `page-pill ${p === currentPage ? 'active' : ''}`;
    btn.textContent = `${start} - ${end}`;
    btn.addEventListener('click', () => onSelectPage(p));
    container.appendChild(btn);
    pills.push(btn);
  }
}

export function updateFloatingCounter(container, displayIndex, pageCount) {
  let badge = document.getElementById('floating-q-counter');
  if (!badge) {
    badge = document.createElement('div');
    badge.id = 'floating-q-counter';
    badge.className = 'floating-counter';
    document.body.appendChild(badge);
  }
  badge.innerHTML = `${displayIndex}<br>──<br>${pageCount}`;
}
