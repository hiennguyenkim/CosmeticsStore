let currentUser = null;

document.addEventListener('DOMContentLoaded', () => {
  checkAuth();
  setupDropdown();
});

// Check current user state
async function checkAuth() {
  try {
    const res = await fetch('/api/auth/me');
    const data = await res.json();
    
    const authSection = document.getElementById('auth-section');
    
    if (res.ok && data.user) {
      currentUser = data.user;
      
      // Update UI for logged in state
      let dashboardUrl = '/user-dashboard';
      if (currentUser.role === 'staff') dashboardUrl = '/staff-dashboard';
      if (currentUser.role === 'admin') dashboardUrl = '/admin-dashboard';

      authSection.innerHTML = `
        <div class="user-menu">
          <button class="user-menu-trigger" id="user-menu-trigger">
            👤 <span>${currentUser.name}</span> ▾
          </button>
          <div class="user-dropdown" id="user-dropdown">
            <a href="${dashboardUrl}">Dashboard của tôi</a>
            <button id="logout-btn">Đăng xuất</button>
          </div>
        </div>
      `;

      // Setup logout handler
      document.getElementById('logout-btn').addEventListener('click', handleLogout);
      
      // Get cart count
      updateCartCount();

      // Show Chat widget if not admin/staff
      if (currentUser.role === 'user') {
        initChatWidget();
      }
    } else {
      currentUser = null;
      // Update UI for anonymous state
      authSection.innerHTML = `
        <div class="auth-btn-group">
          <a href="/login" class="btn btn-outline">Đăng nhập</a>
          <a href="/register" class="btn btn-primary">Đăng ký</a>
        </div>
      `;
      // Clear cart count badge
      const badge = document.querySelector('.cart-badge');
      if (badge) badge.style.display = 'none';
    }
  } catch (error) {
    console.error('Error checking auth state:', error);
  }
}

// Setup user dropdown click toggle
function setupDropdown() {
  document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('user-dropdown');
    const trigger = document.getElementById('user-menu-trigger');
    
    if (trigger && trigger.contains(e.target)) {
      dropdown.classList.toggle('show');
    } else if (dropdown && !dropdown.contains(e.target)) {
      dropdown.classList.remove('show');
    }
  });
}

// Update cart counter
async function updateCartCount() {
  try {
    const res = await fetch('/api/cart');
    if (res.ok) {
      const cart = await res.json();
      const badge = document.querySelector('.cart-badge');
      if (badge) {
        const totalItems = cart.items.reduce((sum, item) => sum + item.quantity, 0);
        if (totalItems > 0) {
          badge.textContent = totalItems;
          badge.style.display = 'flex';
        } else {
          badge.style.display = 'none';
        }
      }
    }
  } catch (error) {
    console.error('Error updating cart count:', error);
  }
}

// Logout handler
async function handleLogout() {
  try {
    const res = await fetch('/api/auth/logout', { method: 'POST' });
    if (res.ok) {
      showToast('Đăng xuất thành công!', 'success');
      setTimeout(() => {
        window.location.href = '/login';
      }, 1000);
    } else {
      showToast('Đăng xuất thất bại.', 'error');
    }
  } catch (error) {
    console.error('Error logging out:', error);
    showToast('Lỗi kết nối máy chủ.', 'error');
  }
}

// Format Currency Utility Helper
function formatPrice(number) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(number);
}
