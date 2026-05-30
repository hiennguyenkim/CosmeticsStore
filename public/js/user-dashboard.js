document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('user-dashboard-page')) {
    initUserDashboard();
  }
});

async function initUserDashboard() {
  setupDashboardTabs();
  loadUserProfile();
  loadUserOrders();
  loadUserFeedbacks();
}

function setupDashboardTabs() {
  const tabs = document.querySelectorAll('.dashboard-menu-item button');
  const panels = document.querySelectorAll('.dashboard-tab-panel');

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;

      tabs.forEach(t => t.classList.remove('active'));
      panels.forEach(p => p.classList.remove('active'));

      tab.classList.add('active');
      document.getElementById(`${target}-panel`).classList.add('active');
    });
  });
}

function loadUserProfile() {
  if (!currentUser) return;

  document.getElementById('profile-name').textContent = currentUser.name;
  document.getElementById('profile-email').textContent = currentUser.email;
  document.getElementById('profile-phone').textContent = currentUser.phone || 'Chưa cập nhật';
  document.getElementById('profile-address').textContent = currentUser.address || 'Chưa cập nhật';

  // Setup password change form handler
  const form = document.getElementById('change-password-form');
  if (form) {
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const oldPassword = document.getElementById('old-password').value;
      const newPassword = document.getElementById('new-password').value;

      try {
        const res = await fetch('/api/auth/change-password', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ oldPassword, newPassword }),
        });
        const data = await res.json();

        if (res.ok) {
          showToast('Đổi mật khẩu thành công!', 'success');
          form.reset();
        } else {
          showToast(data.message || 'Đổi mật khẩu thất bại.', 'error');
        }
      } catch (error) {
        console.error(error);
        showToast('Lỗi kết nối máy chủ.', 'error');
      }
    });
  }
}

async function loadUserOrders() {
  try {
    const res = await fetch('/api/orders/my-orders');
    const orders = await res.json();
    
    const container = document.getElementById('orders-table-body');
    if (!container) return;

    if (orders.length === 0) {
      container.innerHTML = '<tr><td colspan="5" style="text-align: center;">Bạn chưa đặt đơn hàng nào.</td></tr>';
      return;
    }

    container.innerHTML = orders.map(order => {
      const dateStr = new Date(order.createdAt).toLocaleDateString('vi-VN');
      let actionsHtml = `<button class="btn btn-outline" style="padding: 4px 10px; font-size: 12px;" onclick="viewUserOrderDetails('${order._id}')">Chi tiết</button>`;
      
      if (order.status === 'pending') {
        actionsHtml += ` <button class="btn btn-primary" style="padding: 4px 10px; font-size: 12px; background-color: var(--danger-color); margin-left: 5px;" onclick="cancelUserOrder('${order._id}')">Hủy</button>`;
      }

      return `
        <tr>
          <td><strong>${order.orderCode}</strong></td>
          <td>${dateStr}</td>
          <td>${formatPrice(order.totalAmount)}</td>
          <td><span class="status-badge ${order.status}">${order.status}</span></td>
          <td>${actionsHtml}</td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading user orders:', error);
  }
}

async function viewUserOrderDetails(orderId) {
  try {
    const res = await fetch(`/api/orders/${orderId}`);
    const order = await res.json();

    if (res.ok) {
      const itemsHtml = order.items.map(item => `
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; font-size: 13px;">
          <span>${item.name} x ${item.quantity}</span>
          <strong>${formatPrice(item.subtotal)}</strong>
        </div>
      `).join('');

      let cancelReasonHtml = '';
      if (order.status === 'cancelled') {
        cancelReasonHtml = `<p style="margin-top: 10px; color: var(--danger-color); font-size: 13px;"><strong>Lý do hủy:</strong> ${order.cancelReason || 'Không rõ lý do'}</p>`;
      }

      // Add feedback forms for completed products
      let feedbackSection = '';
      if (order.status === 'completed') {
        feedbackSection = `
          <h4 style="margin-top: 20px; border-top: 1px solid var(--border-color); padding-top: 15px; font-size: 14px;">Đánh giá sản phẩm đã nhận:</h4>
          <div style="display: flex; flex-direction: column; gap: 10px; margin-top: 10px;">
            ${order.items.map(item => `
              <div style="display: flex; align-items: center; justify-content: space-between; font-size: 13px;">
                <span>${item.name}</span>
                <button class="btn btn-outline" style="padding: 3px 8px; font-size: 12px;" onclick="openFeedbackModal('${order._id}', '${item.productId}', '${item.name}')">Đánh giá</button>
              </div>
            `).join('')}
          </div>
        `;
      }

      showModal(
        `Chi tiết Đơn hàng: ${order.orderCode}`,
        `<div style="max-height: 400px; overflow-y: auto;">
          <p style="font-size: 13px; margin-bottom: 8px;"><strong>Người nhận:</strong> ${order.fullname}</p>
          <p style="font-size: 13px; margin-bottom: 8px;"><strong>SĐT:</strong> ${order.phone}</p>
          <p style="font-size: 13px; margin-bottom: 15px;"><strong>Địa chỉ:</strong> ${order.address}</p>
          <h4 style="font-size: 14px; margin-bottom: 10px; border-top: 1px solid var(--border-color); padding-top: 10px;">Sản phẩm:</h4>
          ${itemsHtml}
          <div style="border-top: 1px solid var(--border-color); padding-top: 10px; margin-top: 15px; font-size: 13px;">
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
              <span>Tạm tính:</span>
              <span>${formatPrice(order.subtotal)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px; color: var(--danger-color);">
              <span>Giảm giá:</span>
              <span>-${formatPrice(order.discountAmount)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 5px;">
              <span>Phí giao hàng:</span>
              <span>${formatPrice(order.shippingFee)}</span>
            </div>
            <div style="display: flex; justify-content: space-between; font-weight: bold; font-size: 15px; margin-top: 5px;">
              <span>Tổng tiền:</span>
              <span>${formatPrice(order.totalAmount)}</span>
            </div>
          </div>
          ${cancelReasonHtml}
          ${feedbackSection}
        </div>`
      );
    }
  } catch (error) {
    console.error(error);
  }
}

async function cancelUserOrder(orderId) {
  showModal(
    'Xác nhận Hủy Đơn hàng',
    `<p>Bạn có chắc chắn muốn hủy đơn hàng này?</p>
     <div style="margin-top: 12px;">
       <label style="display: block; font-size: 13px; font-weight: 500; margin-bottom: 5px;">Lý do hủy đơn:</label>
       <input type="text" id="cancel-reason-input" style="width: 100%;" placeholder="Nhập lý do hủy...">
     </div>`,
    async (modalOverlay) => {
      const reason = modalOverlay.querySelector('#cancel-reason-input').value.trim() || 'Khách hàng chủ động hủy';
      
      try {
        const res = await fetch(`/api/orders/${orderId}/cancel`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ cancelReason: reason }),
        });
        
        if (res.ok) {
          showToast('Hủy đơn hàng thành công!', 'success');
          loadUserOrders();
        } else {
          const data = await res.json();
          showToast(data.message || 'Không thể hủy đơn hàng.', 'error');
        }
      } catch (error) {
        console.error(error);
      }
    }
  );
}

function openFeedbackModal(orderId, productId, productName) {
  showModal(
    `Đánh giá sản phẩm: ${productName}`,
    `<div>
       <div style="margin-bottom: 15px;">
         <label style="display: block; font-size: 13px; font-weight: 500; margin-bottom: 6px;">Số sao đánh giá (1-5):</label>
         <select id="feedback-rating-select" style="width: 100%;">
           <option value="5">⭐⭐⭐⭐⭐ - Rất thích</option>
           <option value="4">⭐⭐⭐⭐ - Hài lòng</option>
           <option value="3">⭐⭐⭐ - Bình thường</option>
           <option value="2">⭐⭐ - Tạm ổn</option>
           <option value="1">⭐ - Rất tệ</option>
         </select>
       </div>
       <div>
         <label style="display: block; font-size: 13px; font-weight: 500; margin-bottom: 6px;">Nội dung đánh giá:</label>
         <textarea id="feedback-content-text" style="width: 100%; height: 100px; resize: none;" placeholder="Chia sẻ trải nghiệm của bạn về sản phẩm..."></textarea>
       </div>
     </div>`,
    async (modalOverlay) => {
      const rating = modalOverlay.querySelector('#feedback-rating-select').value;
      const content = modalOverlay.querySelector('#feedback-content-text').value.trim();

      if (!content) {
        showToast('Nội dung đánh giá không được để trống.', 'warning');
        return;
      }

      try {
        const res = await fetch('/api/feedbacks', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ productId, rating, content }),
        });
        const data = await res.json();

        if (res.ok) {
          showToast(data.message, 'success');
          loadUserFeedbacks();
        } else {
          showToast(data.message || 'Lỗi gửi đánh giá.', 'error');
        }
      } catch (error) {
        console.error(error);
      }
    }
  );
}

async function loadUserFeedbacks() {
  try {
    const res = await fetch('/api/feedbacks/my-feedbacks');
    const feedbacks = await res.json();

    const container = document.getElementById('feedbacks-table-body');
    if (!container) return;

    if (feedbacks.length === 0) {
      container.innerHTML = '<tr><td colspan="5" style="text-align: center;">Bạn chưa gửi đánh giá nào.</td></tr>';
      return;
    }

    container.innerHTML = feedbacks.map(fb => {
      const dateStr = new Date(fb.createdAt).toLocaleDateString('vi-VN');
      const starsStr = '⭐'.repeat(fb.rating) + '☆'.repeat(5 - fb.rating);
      
      let statusLabel = 'Chờ duyệt';
      if (fb.status === 'approved') statusLabel = 'Đã duyệt';
      if (fb.status === 'hidden') statusLabel = 'Đã ẩn';

      const replyHtml = fb.reply
        ? `<div style="margin-top: 8px; font-size: 12px; color: var(--primary-color);"><strong>Phản hồi:</strong> ${fb.reply}</div>`
        : '';

      return `
        <tr>
          <td><strong>${fb.productId.name}</strong></td>
          <td><span style="color: #f6ad55;">${starsStr}</span></td>
          <td>
            <div>${fb.content}</div>
            ${replyHtml}
          </td>
          <td>${dateStr}</td>
          <td><span class="status-badge ${fb.status}">${statusLabel}</span></td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading feedbacks:', error);
  }
}
