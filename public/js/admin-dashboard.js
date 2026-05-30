let productsList = [];
let promotionsList = [];
let editingProductId = null;
let editingPromotionId = null;

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('admin-dashboard-page')) {
    initAdminDashboard();
  }
});

async function initAdminDashboard() {
  setupAdminTabs();
  loadStats();
  loadAdminProducts();
  loadAdminOrders();
  loadAdminAccounts();
  loadAdminPromotions();
}

function setupAdminTabs() {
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

// 1. Calculate & Render Statistics
async function loadStats() {
  try {
    const res = await fetch('/api/orders');
    const orders = await res.json();

    const productsRes = await fetch('/api/products');
    const productsData = await productsRes.json();

    // Total Revenue (Only from completed orders)
    const completedOrders = orders.filter(o => o.status === 'completed');
    const revenue = completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    // Count statistics
    const totalOrdersCount = orders.length;
    const completedOrdersCount = completedOrders.length;
    const pendingOrdersCount = orders.filter(o => o.status === 'pending').length;

    document.getElementById('stat-total-revenue').textContent = formatPrice(revenue);
    document.getElementById('stat-total-orders').textContent = totalOrdersCount;
    document.getElementById('stat-completed-orders').textContent = completedOrdersCount;
    document.getElementById('stat-pending-orders-admin').textContent = pendingOrdersCount;

    // Render Best-selling products (sorting by reviewCount and stars)
    const sortedProducts = [...productsData.products].sort((a, b) => b.reviewCount - a.reviewCount).slice(0, 5);
    const bestSellerContainer = document.getElementById('bestseller-list');
    
    if (bestSellerContainer) {
      if (sortedProducts.length === 0) {
        bestSellerContainer.innerHTML = '<li style="padding: 10px; color: var(--text-muted);">Không có sản phẩm nào.</li>';
        return;
      }
      bestSellerContainer.innerHTML = sortedProducts.map(p => `
        <li style="display: flex; justify-content: space-between; align-items: center; padding: 12px; border-bottom: 1px solid var(--border-color);">
          <div>
            <strong>${p.name}</strong>
            <div style="font-size: 12px; color: var(--text-muted);">${p.category} | Kho: ${p.stock}</div>
          </div>
          <span style="font-weight: bold; color: var(--primary-color);">${p.reviewCount} đánh giá</span>
        </li>
      `).join('');
    }

  } catch (error) {
    console.error('Error loading statistics:', error);
  }
}

// 2. Products Management CRUD
async function loadAdminProducts() {
  try {
    const res = await fetch('/api/products');
    const data = await res.json();
    productsList = data.products;

    const container = document.getElementById('admin-products-table-body');
    if (!container) return;

    if (productsList.length === 0) {
      container.innerHTML = '<tr><td colspan="7" style="text-align: center;">Chưa có sản phẩm nào.</td></tr>';
      return;
    }

    container.innerHTML = productsList.map(p => `
      <tr>
        <td><img src="${p.images[0] || ''}" style="width: 40px; height: 40px; object-fit: cover; border-radius: 4px;"></td>
        <td><strong>${p.name}</strong></td>
        <td>${p.category}</td>
        <td>${formatPrice(p.price)}</td>
        <td>${p.stock}</td>
        <td><span class="status-badge ${p.isActive ? 'completed' : 'cancelled'}">${p.isActive ? 'Active' : 'Hidden'}</span></td>
        <td style="white-space: nowrap;">
          <button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px;" onclick="openProductForm('${p._id}')">Sửa</button>
          <button class="btn btn-primary" style="padding: 4px 8px; font-size: 12px; background-color: var(--danger-color);" onclick="deleteAdminProduct('${p._id}')">Xóa</button>
        </td>
      </tr>
    `).join('');
  } catch (error) {
    console.error('Error loading admin products:', error);
  }
}

function openProductForm(productId = null) {
  editingProductId = productId;
  const formModal = document.getElementById('product-form-modal');
  const modalTitle = document.getElementById('product-modal-title');
  const form = document.getElementById('product-form');

  if (formModal && form) {
    form.reset();
    
    if (editingProductId) {
      modalTitle.textContent = 'Chỉnh sửa Sản phẩm';
      const p = productsList.find(item => item._id === editingProductId);
      if (p) {
        document.getElementById('prod-name').value = p.name || '';
        document.getElementById('prod-category').value = p.category || 'other';
        document.getElementById('prod-brand').value = p.brand || '';
        document.getElementById('prod-price').value = p.price || 0;
        document.getElementById('prod-oldPrice').value = p.oldPrice || '';
        document.getElementById('prod-stock').value = p.stock || 0;
        document.getElementById('prod-description').value = p.description || '';
        document.getElementById('prod-ingredients').value = p.ingredients || '';
        document.getElementById('prod-benefits').value = p.benefits || '';
        document.getElementById('prod-usage').value = p.usage || '';
        document.getElementById('prod-isActive').checked = p.isActive;
        document.getElementById('prod-isFeatured').checked = p.isFeatured;
      }
    } else {
      modalTitle.textContent = 'Thêm Sản phẩm Mới';
    }
    
    formModal.style.display = 'block';
  }
}

function closeProductForm() {
  const formModal = document.getElementById('product-form-modal');
  if (formModal) {
    formModal.style.display = 'none';
  }
}

async function handleProductSubmit(e) {
  e.preventDefault();
  
  const form = document.getElementById('product-form');
  const formData = new FormData(form);
  
  // Make sure checkboxes are correctly sent as true/false
  formData.set('isActive', document.getElementById('prod-isActive').checked);
  formData.set('isFeatured', document.getElementById('prod-isFeatured').checked);

  const url = editingProductId ? `/api/products/${editingProductId}` : '/api/products';
  const method = editingProductId ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      body: formData, // Send multi-part form data
    });
    const data = await res.json();

    if (res.ok) {
      showToast(data.message, 'success');
      closeProductForm();
      loadAdminProducts();
      loadStats();
    } else {
      showToast(data.message || 'Lỗi lưu thông tin sản phẩm.', 'error');
    }
  } catch (error) {
    console.error(error);
  }
}

async function deleteAdminProduct(productId) {
  showModal(
    'Xác nhận Xóa Sản phẩm',
    '<p>Bạn có chắc chắn muốn xóa vĩnh viễn sản phẩm này khỏi hệ thống?</p>',
    async () => {
      try {
        const res = await fetch(`/api/products/${productId}`, { method: 'DELETE' });
        if (res.ok) {
          showToast('Xóa sản phẩm thành công!', 'success');
          loadAdminProducts();
          loadStats();
        }
      } catch (error) {
        console.error(error);
      }
    }
  );
}

// 3. Admin Orders Management (full permissions)
async function loadAdminOrders() {
  try {
    const res = await fetch('/api/orders');
    const orders = await res.json();
    
    const container = document.getElementById('admin-orders-table-body');
    if (!container) return;

    if (orders.length === 0) {
      container.innerHTML = '<tr><td colspan="6" style="text-align: center;">Chưa có đơn hàng nào.</td></tr>';
      return;
    }

    container.innerHTML = orders.map(order => {
      const dateStr = new Date(order.createdAt).toLocaleDateString('vi-VN');
      
      const statusOptions = ['pending', 'processing', 'shipping', 'completed', 'cancelled'];
      const statusSelectHtml = `
        <select style="font-size: 13px; padding: 4px 6px;" onchange="changeOrderStatus('${order._id}', this.value)">
          ${statusOptions.map(opt => `<option value="${opt}" ${order.status === opt ? 'selected' : ''}>${opt.toUpperCase()}</option>`).join('')}
        </select>
      `;

      return `
        <tr>
          <td><strong>${order.orderCode}</strong></td>
          <td>${order.fullname}</td>
          <td>${dateStr}</td>
          <td>${formatPrice(order.totalAmount)}</td>
          <td>${statusSelectHtml}</td>
          <td>
            <button class="btn btn-outline" style="padding: 4px 10px; font-size: 12px;" onclick="viewUserOrderDetails('${order._id}')">Chi tiết</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading admin orders:', error);
  }
}

// 4. Accounts Management
async function loadAdminAccounts() {
  try {
    const res = await fetch('/api/accounts');
    const accounts = await res.json();

    const container = document.getElementById('admin-accounts-table-body');
    if (!container) return;

    container.innerHTML = accounts.map(acc => {
      const dateStr = new Date(acc.createdAt).toLocaleDateString('vi-VN');

      const roleSelect = `
        <select style="font-size: 13px; padding: 4px 6px;" onchange="changeAccountRole('${acc._id}', this.value)">
          <option value="user" ${acc.role === 'user' ? 'selected' : ''}>Khách hàng (User)</option>
          <option value="staff" ${acc.role === 'staff' ? 'selected' : ''}>Nhân viên (Staff)</option>
          <option value="admin" ${acc.role === 'admin' ? 'selected' : ''}>Quản trị viên (Admin)</option>
        </select>
      `;

      const statusSelect = `
        <select style="font-size: 13px; padding: 4px 6px;" onchange="changeAccountStatus('${acc._id}', this.value)">
          <option value="active" ${acc.status === 'active' ? 'selected' : ''}>Hoạt động (Active)</option>
          <option value="blocked" ${acc.status === 'blocked' ? 'selected' : ''}>Khóa (Blocked)</option>
        </select>
      `;

      return `
        <tr>
          <td><strong>${acc.name}</strong></td>
          <td>${acc.email}</td>
          <td>${roleSelect}</td>
          <td>${statusSelect}</td>
          <td>${dateStr}</td>
          <td>
            <button class="btn btn-primary" style="padding: 4px 8px; font-size: 12px; background-color: var(--danger-color);" onclick="deleteAdminAccount('${acc._id}')">Xóa</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading admin accounts:', error);
  }
}

async function changeAccountRole(accId, role) {
  try {
    const res = await fetch(`/api/accounts/${accId}/role`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(data.message, 'success');
      loadAdminAccounts();
    } else {
      showToast(data.message || 'Lỗi đổi quyền hạn.', 'error');
      loadAdminAccounts();
    }
  } catch (error) {
    console.error(error);
  }
}

async function changeAccountStatus(accId, status) {
  try {
    const res = await fetch(`/api/accounts/${accId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    const data = await res.json();
    if (res.ok) {
      showToast(data.message, 'success');
      loadAdminAccounts();
    } else {
      showToast(data.message || 'Lỗi đổi trạng thái tài khoản.', 'error');
      loadAdminAccounts();
    }
  } catch (error) {
    console.error(error);
  }
}

async function deleteAdminAccount(accId) {
  showModal(
    'Xác nhận Xóa Tài khoản',
    '<p>Bạn có chắc chắn muốn xóa vĩnh viễn tài khoản người dùng này?</p>',
    async () => {
      try {
        const res = await fetch(`/api/accounts/${accId}`, { method: 'DELETE' });
        if (res.ok) {
          showToast('Xóa tài khoản thành công!', 'success');
          loadAdminAccounts();
        }
      } catch (error) {
        console.error(error);
      }
    }
  );
}

// 5. Promotions (Coupons) Management
async function loadAdminPromotions() {
  try {
    const res = await fetch('/api/promotions');
    promotionsList = await res.json();

    const container = document.getElementById('admin-promotions-table-body');
    if (!container) return;

    if (promotionsList.length === 0) {
      container.innerHTML = '<tr><td colspan="7" style="text-align: center;">Chưa có mã giảm giá nào.</td></tr>';
      return;
    }

    container.innerHTML = promotionsList.map(p => {
      const expDate = new Date(p.expiryDate).toLocaleDateString('vi-VN');
      const discountVal = p.discountType === 'percent' ? `${p.discountPercent}%` : formatPrice(p.discountAmount);

      return `
        <tr>
          <td><strong>${p.code}</strong></td>
          <td>${discountVal}</td>
          <td>${formatPrice(p.minOrderValue)}</td>
          <td>${p.usedCount}/${p.usageLimit}</td>
          <td>${expDate}</td>
          <td><span class="status-badge ${p.isActive ? 'completed' : 'cancelled'}">${p.isActive ? 'Active' : 'Inactive'}</span></td>
          <td style="white-space: nowrap;">
            <button class="btn btn-outline" style="padding: 4px 8px; font-size: 12px;" onclick="openPromotionForm('${p._id}')">Sửa</button>
            <button class="btn btn-primary" style="padding: 4px 8px; font-size: 12px; background-color: var(--danger-color);" onclick="deleteAdminPromotion('${p._id}')">Xóa</button>
          </td>
        </tr>
      `;
    }).join('');
  } catch (error) {
    console.error('Error loading promotions:', error);
  }
}

function openPromotionForm(promoId = null) {
  editingPromotionId = promoId;
  const formModal = document.getElementById('promotion-form-modal');
  const modalTitle = document.getElementById('promotion-modal-title');
  const form = document.getElementById('promotion-form');

  if (formModal && form) {
    form.reset();
    togglePromoFields();

    if (editingPromotionId) {
      modalTitle.textContent = 'Chỉnh sửa Mã Giảm Giá';
      const p = promotionsList.find(item => item._id === editingPromotionId);
      if (p) {
        document.getElementById('promo-code').value = p.code || '';
        document.getElementById('promo-description').value = p.description || '';
        document.getElementById('promo-discountType').value = p.discountType || 'percent';
        document.getElementById('promo-discountPercent').value = p.discountPercent || '';
        document.getElementById('promo-discountAmount').value = p.discountAmount || '';
        document.getElementById('promo-minOrderValue').value = p.minOrderValue || 0;
        document.getElementById('promo-maxDiscount').value = p.maxDiscount || '';
        document.getElementById('promo-usageLimit').value = p.usageLimit || 1;
        document.getElementById('promo-isActive').checked = p.isActive;

        // Date input formatting (yyyy-MM-dd)
        if (p.expiryDate) {
          const date = new Date(p.expiryDate);
          const yyyy = date.getFullYear();
          const mm = String(date.getMonth() + 1).padStart(2, '0');
          const dd = String(date.getDate()).padStart(2, '0');
          document.getElementById('promo-expiryDate').value = `${yyyy}-${mm}-${dd}`;
        }
        
        togglePromoFields();
      }
    } else {
      modalTitle.textContent = 'Tạo Mã Giảm Giá Mới';
    }

    formModal.style.display = 'block';
  }
}

function closePromotionForm() {
  const formModal = document.getElementById('promotion-form-modal');
  if (formModal) {
    formModal.style.display = 'none';
  }
}

function togglePromoFields() {
  const type = document.getElementById('promo-discountType').value;
  const percentRow = document.getElementById('percent-row');
  const fixedRow = document.getElementById('fixed-row');

  if (type === 'percent') {
    percentRow.style.display = 'grid';
    fixedRow.style.display = 'none';
  } else {
    percentRow.style.display = 'none';
    fixedRow.style.display = 'grid';
  }
}

async function handlePromotionSubmit(e) {
  e.preventDefault();

  const code = document.getElementById('promo-code').value.trim().toUpperCase();
  const description = document.getElementById('promo-description').value.trim();
  const discountType = document.getElementById('promo-discountType').value;
  const discountPercent = Number(document.getElementById('promo-discountPercent').value) || 0;
  const discountAmount = Number(document.getElementById('promo-discountAmount').value) || 0;
  const minOrderValue = Number(document.getElementById('promo-minOrderValue').value) || 0;
  const maxDiscount = Number(document.getElementById('promo-maxDiscount').value) || undefined;
  const usageLimit = Number(document.getElementById('promo-usageLimit').value);
  const expiryDate = document.getElementById('promo-expiryDate').value;
  const isActive = document.getElementById('promo-isActive').checked;

  if (!code || !expiryDate || !usageLimit) {
    showToast('Vui lòng nhập đầy đủ Mã, Hạn sử dụng và Lượt dùng.', 'warning');
    return;
  }

  const url = editingPromotionId ? `/api/promotions/${editingPromotionId}` : '/api/promotions';
  const method = editingPromotionId ? 'PUT' : 'POST';

  try {
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        description,
        discountType,
        discountPercent,
        discountAmount,
        minOrderValue,
        maxDiscount,
        usageLimit,
        expiryDate,
        isActive,
      }),
    });
    const data = await res.json();

    if (res.ok) {
      showToast(data.message, 'success');
      closePromotionForm();
      loadAdminPromotions();
    } else {
      showToast(data.message || 'Lỗi lưu thông tin mã giảm giá.', 'error');
    }
  } catch (error) {
    console.error(error);
  }
}

async function deleteAdminPromotion(promoId) {
  showModal(
    'Xác nhận Xóa Mã Giảm Giá',
    '<p>Bạn có chắc chắn muốn xóa vĩnh viễn mã giảm giá này khỏi hệ thống?</p>',
    async () => {
      try {
        const res = await fetch(`/api/promotions/${promoId}`, { method: 'DELETE' });
        if (res.ok) {
          showToast('Xóa mã giảm giá thành công!', 'success');
          loadAdminPromotions();
        }
      } catch (error) {
        console.error(error);
      }
    }
  );
}
