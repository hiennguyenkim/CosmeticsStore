let cartData = null;
let appliedDiscount = 0;
let couponCode = '';

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('checkout-page')) {
    initCheckout();
  }
});

async function initCheckout() {
  try {
    // 1. Verify user logged in
    const authRes = await fetch('/api/auth/me');
    const authData = await authRes.json();
    
    if (!authRes.ok || !authData.user) {
      showToast('Vui lòng đăng nhập để thực hiện thanh toán.', 'warning');
      window.location.href = '/login';
      return;
    }

    // Autofill user information
    const user = authData.user;
    document.getElementById('fullname').value = user.name || '';
    document.getElementById('phone').value = user.phone || '';
    document.getElementById('address').value = user.address || '';

    // 2. Load Cart
    const cartRes = await fetch('/api/cart');
    const cartPayload = await cartRes.json();
    cartData = cartPayload.cart || cartPayload;

    if (!cartRes.ok || cartData.items.length === 0) {
      showToast('Giỏ hàng trống. Không thể thanh toán.', 'warning');
      window.location.href = '/cart';
      return;
    }

    // 3. Check Session Storage for Coupon
    const storedCoupon = sessionStorage.getItem('appliedCoupon');
    if (storedCoupon) {
      const parsed = JSON.parse(storedCoupon);
      couponCode = parsed.code;
      appliedDiscount = parsed.discountAmount;
    }

    renderCheckoutSummary();
    setupCheckoutForm();

  } catch (error) {
    console.error('Error initializing checkout:', error);
  }
}

function renderCheckoutSummary() {
  const container = document.getElementById('checkout-items-list');
  if (!container) return;

  container.innerHTML = cartData.items.map(item => `
    <div style="display: flex; justify-content: space-between; margin-bottom: 12px; font-size: 14px;">
      <span style="color: var(--text-muted);">${item.name} x ${item.quantity}</span>
      <span>${formatPrice(item.subtotal)}</span>
    </div>
  `).join('');

  const subtotal = cartData.items.reduce((sum, item) => sum + item.subtotal, 0);
  const shipping = 30000;
  const total = Math.max(0, subtotal - appliedDiscount + shipping);

  document.getElementById('checkout-subtotal').textContent = formatPrice(subtotal);
  document.getElementById('checkout-shipping').textContent = formatPrice(shipping);
  
  const discountRow = document.getElementById('checkout-discount-row');
  const discountEl = document.getElementById('checkout-discount');
  
  if (appliedDiscount > 0) {
    discountRow.style.display = 'flex';
    discountEl.textContent = `-${formatPrice(appliedDiscount)}`;
  } else {
    discountRow.style.display = 'none';
  }

  document.getElementById('checkout-total').textContent = formatPrice(total);
  updateQR();
}

function updateQR() {
  const paymentMethodEl = document.querySelector('input[name="paymentMethod"]:checked');
  if (!paymentMethodEl) return;
  
  const paymentMethod = paymentMethodEl.value;
  const detailsBlock = document.getElementById('bank-transfer-details');
  if (!detailsBlock) return;

  if (paymentMethod === 'bank_transfer') {
    detailsBlock.style.display = 'block';
    
    // Calculate total
    const subtotal = cartData ? cartData.items.reduce((sum, item) => sum + item.subtotal, 0) : 0;
    const shipping = 30000;
    const total = Math.max(0, subtotal - appliedDiscount + shipping);
    
    // Update amount text
    document.getElementById('qr-amount-text').textContent = formatPrice(total);
    
    // Get phone number
    const phone = document.getElementById('phone').value.trim() || '[Số điện thoại]';
    document.getElementById('qr-desc-text').textContent = `LAXANH ${phone}`;
    
    // Generate VietQR URL
    // MB Bank template compact2, account 1903333338888
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    const addInfo = encodeURIComponent(`LAXANH ${cleanPhone || 'CHUYENKHOAN'}`);
    const qrUrl = `https://img.vietqr.io/image/MB-1903333338888-compact2.png?amount=${total}&addInfo=${addInfo}&accountName=CONG%20TY%20TNHH%20MY%20PHAM%20LA%20XANH`;
    
    document.getElementById('checkout-qr-img').src = qrUrl;
  } else {
    detailsBlock.style.display = 'none';
  }
}

function setupCheckoutForm() {
  const form = document.getElementById('checkout-form');
  if (!form) return;

  // Add listeners for dynamic QR updates
  document.querySelectorAll('input[name="paymentMethod"]').forEach(radio => {
    radio.addEventListener('change', updateQR);
  });
  
  const phoneInput = document.getElementById('phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', updateQR);
  }

  // Initial update
  updateQR();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const fullname = document.getElementById('fullname').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const address = document.getElementById('address').value.trim();
    const note = document.getElementById('note').value.trim();
    const paymentMethod = document.querySelector('input[name="paymentMethod"]:checked').value;

    if (!fullname || !phone || !address) {
      showToast('Vui lòng điền đầy đủ Họ tên, Số điện thoại và Địa chỉ giao hàng.', 'warning');
      return;
    }

    if (!/^0\d{8,10}$/.test(phone)) {
      showToast('Số điện thoại không hợp lệ.', 'warning');
      return;
    }

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullname,
          phone,
          address,
          note,
          couponCode,
          paymentMethod,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        showToast('Đặt hàng thành công!', 'success');
        sessionStorage.removeItem('appliedCoupon');
        setTimeout(() => {
          window.location.href = `/order-success?code=${data.order.orderCode}&id=${data.order._id || data.orderId}`;
        }, 1000);
      } else {
        showToast(data.message || 'Đặt hàng thất bại. Vui lòng thử lại.', 'error');
      }
    } catch (error) {
      console.error('Error placing order:', error);
      showToast('Lỗi kết nối máy chủ.', 'error');
    }
  });
}
