function showToast(message, type = 'info') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast-box toast-${type}`;
  
  let icon = 'ℹ️';
  if (type === 'success') icon = '✅';
  else if (type === 'error') icon = '❌';
  else if (type === 'warning') icon = '⚠️';

  toast.innerHTML = `
    <span class="toast-icon">${icon}</span>
    <div class="toast-msg">${message}</div>
    <button class="toast-close">&times;</button>
  `;

  container.appendChild(toast);

  // Close button trigger
  toast.querySelector('.toast-close').addEventListener('click', () => {
    toast.classList.add('toast-leave');
    setTimeout(() => toast.remove(), 400);
  });

  // Auto clear after 4 seconds
  setTimeout(() => {
    if (toast.parentNode) {
      toast.classList.add('toast-leave');
      setTimeout(() => {
        if (toast.parentNode) toast.remove();
      }, 400);
    }
  }, 4000);
}

// Global modal helper utility
function showModal(title, contentHtml, onConfirm = null) {
  // Remove existing modal if any
  const existing = document.querySelector('.modal-overlay');
  if (existing) existing.remove();

  const modalOverlay = document.createElement('div');
  modalOverlay.className = 'modal-overlay';
  
  modalOverlay.innerHTML = `
    <div class="modal-content">
      <div class="modal-header">
        <h3>${title}</h3>
        <button class="modal-close">&times;</button>
      </div>
      <div class="modal-body">
        ${contentHtml}
      </div>
      <div class="modal-footer">
        <button class="btn btn-outline modal-cancel-btn">Hủy</button>
        <button class="btn btn-primary modal-confirm-btn">Xác nhận</button>
      </div>
    </div>
  `;

  document.body.appendChild(modalOverlay);

  // Show animation trigger
  setTimeout(() => modalOverlay.classList.add('show'), 10);

  const closeModal = () => {
    modalOverlay.classList.remove('show');
    setTimeout(() => modalOverlay.remove(), 300);
  };

  modalOverlay.querySelector('.modal-close').addEventListener('click', closeModal);
  modalOverlay.querySelector('.modal-cancel-btn').addEventListener('click', closeModal);

  const confirmBtn = modalOverlay.querySelector('.modal-confirm-btn');
  if (onConfirm) {
    confirmBtn.addEventListener('click', () => {
      onConfirm(modalOverlay);
      closeModal();
    });
  } else {
    confirmBtn.addEventListener('click', closeModal);
  }
}
