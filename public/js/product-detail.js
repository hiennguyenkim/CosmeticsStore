let product = null;

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('product-detail-page')) {
    initProductDetail();
  }
});

async function initProductDetail() {
  const pathParts = window.location.pathname.split('/');
  const slug = pathParts[pathParts.length - 1];
  
  if (!slug) return;
  
  try {
    const res = await fetch(`/api/products/slug/${slug}`);
    if (res.ok) {
      product = await res.json();
      renderProductInfo();
      setupTabs();
      loadFeedbacks();
    } else {
      window.location.href = '/404.html';
    }
  } catch (error) {
    console.error('Error loading product details:', error);
  }
}

function renderProductInfo() {
  if (!product) return;
  
  // Set images
  const mainImg = document.getElementById('main-img');
  const thumbsContainer = document.getElementById('thumbnails-container');
  
  if (mainImg) mainImg.src = product.images[0] || 'https://via.placeholder.com/450';
  
  if (thumbsContainer) {
    if (product.images.length > 1) {
      thumbsContainer.innerHTML = product.images.map((img, index) => {
        const activeClass = index === 0 ? 'active' : '';
        return `<img src="${img}" alt="${product.name} ${index + 1}" class="thumbnail-img ${activeClass}" onclick="switchMainImage(this, '${img}')">`;
      }).join('');
    } else {
      thumbsContainer.innerHTML = '';
    }
  }
  
  // Set texts
  document.getElementById('product-brand').textContent = product.brand || 'Lá Xanh';
  document.getElementById('product-title').textContent = product.name;
  
  // Ratings
  const starsContainer = document.getElementById('product-stars');
  if (starsContainer) {
    starsContainer.innerHTML = `⭐ ${product.stars} <span>(${product.reviewCount} đánh giá)</span>`;
  }
  
  // Price
  document.getElementById('product-price').textContent = formatPrice(product.price);
  const oldPriceEl = document.getElementById('product-old-price');
  if (oldPriceEl) {
    if (product.oldPrice) {
      oldPriceEl.textContent = formatPrice(product.oldPrice);
      oldPriceEl.style.display = 'inline';
    } else {
      oldPriceEl.style.display = 'none';
    }
  }
  
  // Stock
  const stockEl = document.getElementById('product-stock');
  if (stockEl) {
    if (product.stock > 0) {
      stockEl.textContent = `Còn hàng (${product.stock} sản phẩm)`;
      stockEl.className = 'detail-stock in-stock';
    } else {
      stockEl.textContent = 'Hết hàng';
      stockEl.className = 'detail-stock out-of-stock';
    }
  }
  
  // Tabs info
  document.getElementById('tab-description').textContent = product.description || 'Chưa có mô tả.';
  document.getElementById('tab-ingredients').textContent = product.ingredients || 'Thành phần hoàn toàn tự nhiên.';
  document.getElementById('tab-benefits').textContent = product.benefits || 'Đang cập nhật công dụng.';
  document.getElementById('tab-usage').textContent = product.usage || 'Sử dụng hàng ngày để có kết quả tốt nhất.';
  
  // Setup Qty controls
  const qtyInput = document.getElementById('qty-input');
  const decBtn = document.getElementById('dec-btn');
  const incBtn = document.getElementById('inc-btn');
  
  if (qtyInput && decBtn && incBtn) {
    decBtn.onclick = () => {
      let val = Number(qtyInput.value);
      if (val > 1) qtyInput.value = val - 1;
    };
    incBtn.onclick = () => {
      let val = Number(qtyInput.value);
      if (val < product.stock) qtyInput.value = val + 1;
    };
  }
  
  // Add to cart buttons
  const addCartBtn = document.getElementById('add-to-cart-btn');
  if (addCartBtn) {
    addCartBtn.onclick = handleAddToCart;
  }
}

function switchMainImage(thumb, src) {
  document.getElementById('main-img').src = src;
  document.querySelectorAll('.thumbnail-img').forEach(t => t.classList.remove('active'));
  thumb.classList.add('active');
}

function setupTabs() {
  const tabs = document.querySelectorAll('.detail-tab-btn');
  const contents = document.querySelectorAll('.detail-tab-content');
  
  tabs.forEach(tab => {
    tab.onclick = () => {
      const target = tab.dataset.tab;
      
      tabs.forEach(t => t.classList.remove('active'));
      contents.forEach(c => c.classList.remove('active'));
      
      tab.classList.add('active');
      document.getElementById(`tab-${target}-panel`).classList.add('active');
    };
  });
}

async function loadFeedbacks() {
  if (!product) return;
  
  try {
    const res = await fetch(`/api/feedbacks/product/${product._id}`);
    const reviews = await res.json();
    
    const countEl = document.getElementById('reviews-count');
    const avgEl = document.getElementById('reviews-avg-num');
    const listEl = document.getElementById('review-list-container');
    
    if (res.ok) {
      if (countEl) countEl.textContent = `${reviews.length} đánh giá`;
      if (avgEl) avgEl.textContent = product.stars || '0.0';
      
      if (listEl) {
        if (reviews.length === 0) {
          listEl.innerHTML = '<div style="text-align: center; color: var(--text-muted); padding: 20px;">Sản phẩm chưa có đánh giá nào được duyệt.</div>';
          return;
        }
        
        listEl.innerHTML = reviews.map(r => {
          const starsStr = '⭐'.repeat(r.rating) + '☆'.repeat(5 - r.rating);
          const dateStr = new Date(r.createdAt).toLocaleDateString('vi-VN');
          
          let replyHtml = '';
          if (r.reply) {
            replyHtml = `
              <div class="review-reply">
                <div class="review-reply-author">Phản hồi từ cửa hàng:</div>
                <div>${r.reply}</div>
              </div>
            `;
          }
          
          return `
            <div class="review-card">
              <div class="review-header">
                <div class="review-author">${r.name} <span style="color: #f6ad55; font-size: 13px; margin-left: 8px;">${starsStr}</span></div>
                <div class="review-date">${dateStr}</div>
              </div>
              <div class="review-text">${r.content}</div>
              ${replyHtml}
            </div>
          `;
        }).join('');
      }
    }
  } catch (error) {
    console.error('Error loading feedbacks:', error);
  }
}

async function handleAddToCart() {
  const userStr = localStorage.getItem('currentUser');
  if (!userStr) {
    showToast('Vui lòng đăng nhập để thêm sản phẩm vào giỏ.', 'warning');
    setTimeout(() => { window.location.href = '/login.html'; }, 1000);
    return;
  }
  
  const qty = Number(document.getElementById('qty-input').value) || 1;
  
  if (product.stock < qty) {
    showToast('Sản phẩm đã hết hàng hoặc không đủ số lượng trong kho.', 'error');
    return;
  }
  
  try {
    const res = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: product._id, quantity: qty }),
    });
    const data = await res.json();
    
    if (res.ok) {
      showToast('Đã thêm sản phẩm vào giỏ hàng thành công!', 'success');
      updateCartCount();
    } else {
      showToast(data.message || 'Lỗi thêm sản phẩm vào giỏ.', 'error');
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    showToast('Lỗi kết nối máy chủ.', 'error');
  }
}
