let cartData = null;
let appliedDiscount = 0;
let couponCode = '';

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('cart-page')) {
    loadCart();
    setupCartControls();
  }
});

async function loadCart() {
  try {
    const res = await fetch('/api/cart');
    if (res.ok) {
      const data = await res.json();
      cartData = data.cart || data;
      renderCart();
    } else {
      showToast('Không thể tải giỏ hàng.', 'error');
    }
  } catch (error) {
    console.error('Error loading cart:', error);
    showToast('Lỗi kết nối máy chủ.', 'error');
  }
}

function renderCart() {
  const container = document.getElementById('cart-items-container');
  const summaryContainer = document.getElementById('cart-summary');
  
  if (!container) return;

  if (!cartData || cartData.items.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 60px 20px;">
        <div style="font-size: 48px; margin-bottom: 20px;">🛒</div>
        <h3>Giỏ hàng của bạn đang trống!</h3>
        <p style="color: var(--text-muted); margin: 10px 0 20px;">Hãy tham khảo thêm nhiều sản phẩm tự nhiên của Lá Xanh nhé.</p>
        <a href="/products" class="btn btn-primary">Mua sắm ngay</a>
      </div>
    `;
    if (summaryContainer) summaryContainer.style.display = 'none';
    return;
  }

  if (summaryContainer) summaryContainer.style.display = 'block';

  // Render items list
  container.innerHTML = cartData.items.map(item => {
    const productId = typeof item.productId === 'object' ? item.productId._id : item.productId;
    const mainImg = item.image || 'https://via.placeholder.com/80';
    const maxStock = item.stock || (item.productId && item.productId.stock) || 99;
    
    return `
      <div class="cart-item" style="display: flex; align-items: center; justify-content: space-between; padding: 20px 0; border-bottom: 1px solid var(--border-color);">
        <img src="${mainImg}" alt="${item.name}" style="width: 80px; height: 80px; object-fit: cover; border-radius: var(--radius-sm);">
        
        <div style="flex: 1; margin-left: 20px;">
          <h4 style="font-size: 16px; margin-bottom: 4px;">${item.name}</h4>
          <span style="color: var(--primary-color); font-weight: bold;">${formatPrice(item.price)}</span>
        </div>
        
        <div class="qty-input-wrapper" style="margin-right: 30px;">
          <button class="qty-btn" onclick="adjustQty('${productId}', ${item.quantity - 1})">-</button>
          <input type="text" class="qty-input" value="${item.quantity}" readonly>
          <button class="qty-btn" onclick="adjustQty('${productId}', ${item.quantity + 1}, ${maxStock})">+</button>
        </div>
        
        <div style="width: 120px; font-weight: bold; text-align: right;">
          ${formatPrice(item.subtotal)}
        </div>
        
        <button onclick="removeCartItem('${productId}')" style="margin-left: 25px; color: var(--danger-color); font-size: 18px;">
          🗑️
        </button>
      </div>
    `;
  }).join('');

  // Update Summary
  updateSummaryCalculations();
}

async function adjustQty(productId, newQty, maxStock = 999) {
  if (newQty < 1) return;
  if (newQty > maxStock) {
    showToast(`Không đủ số lượng sản phẩm trong kho (Tối đa: ${maxStock})`, 'warning');
    return;
  }

  try {
    const res = await fetch('/api/cart/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity: newQty }),
    });
    const data = await res.json();
    
    if (res.ok) {
      cartData = data.cart || data;
      renderCart();
      syncCartCountWithServer();
    } else {
      showToast(data.message || 'Lỗi cập nhật giỏ hàng.', 'error');
    }
  } catch (error) {
    console.error('Error adjusting qty:', error);
  }
}

async function removeCartItem(productId) {
  try {
    const res = await fetch(`/api/cart/remove/${productId}`, { method: 'DELETE' });
    const data = await res.json();
    
    if (res.ok) {
      showToast('Đã xóa sản phẩm khỏi giỏ hàng.', 'info');
      cartData = data.cart || data;
      renderCart();
      syncCartCountWithServer();
      // Recalculate discount if coupon applied
      if (couponCode) applyCouponCode();
    } else {
      showToast('Xóa sản phẩm thất bại.', 'error');
    }
  } catch (error) {
    console.error('Error removing item:', error);
  }
}

function updateSummaryCalculations() {
  const subtotal = cartData.items.reduce((sum, item) => sum + item.subtotal, 0);
  const shipping = 30000;
  
  document.getElementById('summary-subtotal').textContent = formatPrice(subtotal);
  document.getElementById('summary-shipping').textContent = formatPrice(shipping);
  
  const total = Math.max(0, subtotal - appliedDiscount + shipping);
  document.getElementById('summary-total').textContent = formatPrice(total);
}

function setupCartControls() {
  const applyPromoBtn = document.getElementById('apply-promo-btn');
  const clearCartBtn = document.getElementById('clear-cart-btn');
  const checkoutBtn = document.getElementById('checkout-btn');

  if (applyPromoBtn) {
    applyPromoBtn.addEventListener('click', applyCouponCode);
  }

  if (clearCartBtn) {
    clearCartBtn.addEventListener('click', () => {
      showModal(
        'Xác nhận xóa giỏ hàng',
        '<p>Bạn có chắc chắn muốn dọn sạch toàn bộ giỏ hàng?</p>',
        async () => {
          try {
            const res = await fetch('/api/cart/clear', { method: 'DELETE' });
            if (res.ok) {
              showToast('Đã dọn sạch giỏ hàng.', 'info');
              loadCart();
              syncCartCountWithServer();
              appliedDiscount = 0;
              couponCode = '';
              sessionStorage.removeItem('appliedCoupon');
            }
          } catch (error) {
            console.error('Error clearing cart:', error);
          }
        }
      );
    });
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      if (couponCode && appliedDiscount > 0) {
        sessionStorage.setItem('appliedCoupon', JSON.stringify({ code: couponCode, discountAmount: appliedDiscount }));
      } else {
        sessionStorage.removeItem('appliedCoupon');
      }
      window.location.href = '/checkout';
    });
  }
}

async function applyCouponCode() {
  const input = document.getElementById('promo-input');
  if (!input || !input.value) return;

  const code = input.value.trim().toUpperCase();
  const subtotal = cartData.items.reduce((sum, item) => sum + item.subtotal, 0);

  try {
    const res = await fetch('/api/promotions/apply', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, orderValue: subtotal }),
    });
    const data = await res.json();

    if (res.ok) {
      appliedDiscount = data.discountAmount;
      couponCode = data.code;
      
      document.getElementById('summary-discount-row').style.display = 'flex';
      document.getElementById('summary-discount').textContent = `-${formatPrice(appliedDiscount)}`;
      showToast(data.message, 'success');
      updateSummaryCalculations();
    } else {
      appliedDiscount = 0;
      couponCode = '';
      document.getElementById('summary-discount-row').style.display = 'none';
      showToast(data.message || 'Mã giảm giá không hợp lệ.', 'warning');
      updateSummaryCalculations();
    }
  } catch (error) {
    console.error('Error applying coupon:', error);
    showToast('Lỗi kết nối máy chủ.', 'error');
  }
}
