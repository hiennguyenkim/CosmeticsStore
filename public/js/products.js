let currentPage = 1;
const limit = 9;

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('product-catalog')) {
    loadProducts();
    setupFilters();
  }
});

async function loadProducts(page = 1) {
  currentPage = page;
  
  const searchInput = document.getElementById('search-input');
  const sortSelect = document.getElementById('sort-select');
  const categoryBoxes = document.querySelectorAll('.category-filter:checked');
  const categories = Array.from(categoryBoxes).map(cb => cb.value);
  const minPrice = document.getElementById('min-price').value;
  const maxPrice = document.getElementById('max-price').value;
  
  let url = `/api/products?page=${currentPage}&limit=${limit}`;
  if (searchInput && searchInput.value) url += `&search=${encodeURIComponent(searchInput.value)}`;
  if (sortSelect && sortSelect.value) url += `&sort=${sortSelect.value}`;
  if (minPrice) url += `&minPrice=${minPrice}`;
  if (maxPrice) url += `&maxPrice=${maxPrice}`;
  if (categories.length > 0) url += `&category=${categories[0]}`;
  
  try {
    // Fetch products and wishlist in parallel if logged in
    const userStr = localStorage.getItem('currentUser');
    let wishlistIds = [];
    
    const [prodRes, wishRes] = await Promise.all([
      fetch(url),
      userStr ? fetch('/api/wishlist') : Promise.resolve({ ok: false })
    ]);

    const prodData = await prodRes.json();
    if (wishRes.ok) {
      const wishData = await wishRes.json();
      wishlistIds = wishData.wishlist.map(item => item._id || item);
    }
    
    if (prodRes.ok) {
      renderProductGrid(prodData.products, wishlistIds);
      renderPagination(prodData.totalPages, prodData.currentPage);
    }
  } catch (error) {
    console.error('Error loading products:', error);
  }
}

async function toggleWishlist(event, productId) {
  event.preventDefault();
  event.stopPropagation();
  
  const userStr = localStorage.getItem('currentUser');
  if (!userStr) {
    showToast('Vui lòng đăng nhập để thêm vào yêu thích.', 'warning');
    return;
  }
  
  try {
    const res = await fetch('/api/wishlist/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId })
    });
    
    if (res.ok) {
      const data = await res.json();
      showToast(data.message, 'success');
      const btn = event.currentTarget;
      if (data.action === 'added') {
        btn.classList.add('active');
        btn.innerHTML = '❤️';
      } else {
        btn.classList.remove('active');
        btn.innerHTML = '🤍';
      }
    }
  } catch(e) {
    console.error(e);
  }
}

function renderProductGrid(products, wishlistIds = []) {
  const grid = document.getElementById('product-grid');
  if (!grid) return;
  
  if (products.length === 0) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">Không tìm thấy sản phẩm nào phù hợp.</div>';
    return;
  }
  
  grid.innerHTML = products.map(product => {
    const mainImg = product.images && product.images[0] ? product.images[0] : (product.image || 'https://via.placeholder.com/220');
    const isLiked = wishlistIds.includes(product._id);
    const wishIcon = isLiked ? '❤️' : '🤍';
    const wishClass = isLiked ? 'wishlist-btn active' : 'wishlist-btn';

    const oldPriceHtml = product.oldPrice 
      ? `<span class="product-card-old-price"><del>${(product.oldPrice).toLocaleString('vi-VN')}đ</del></span>` 
      : '';
      
    const ratingHtml = product.reviewCount > 0
      ? `⭐ ${product.stars} <span>(${product.reviewCount} đánh giá)</span>`
      : 'Chưa có đánh giá';
      
    const featuredBadge = product.isFeatured
      ? '<span class="badge-featured">Bán chạy</span>'
      : '';

    return `
      <div class="product-card" onclick="window.location.href='/chi-tiet-san-pham.html?id=${product._id}'" style="cursor: pointer;">
        ${featuredBadge}
        <button class="${wishClass}" onclick="event.stopPropagation(); toggleWishlist(event, '${product._id}')" title="Yêu thích">${wishIcon}</button>
        <img src="${mainImg}" alt="${product.name}" class="product-card-img">
        <div class="product-card-info">
          <div class="product-card-category">${product.category || 'Mỹ phẩm'}</div>
          <h3 class="product-card-title">${product.name}</h3>
          <div class="product-card-rating" style="margin: 8px 0; color: #f59e0b; font-size: 13px;">
            ${ratingHtml}
          </div>
          <div class="product-card-price-row" style="display: flex; gap: 10px; align-items: center; margin-bottom: 12px;">
            <span class="product-card-price" style="font-weight: 800; color: var(--primary); font-size: 16px;">${(product.price).toLocaleString('vi-VN')}đ</span>
            ${oldPriceHtml}
          </div>
          <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <button onclick="event.stopPropagation(); quickAddToCart(event, '${product._id}', '${mainImg}')" class="btn btn-outline" style="width: 100%; border: 1.5px solid var(--primary); padding: 8px; border-radius: 999px; background: white; color: var(--primary); font-weight: bold; cursor: pointer; transition: all 0.2s; font-size: 12px;">+ Giỏ hàng</button>
            <button onclick="event.stopPropagation(); buyNow(event, '${product._id}')" class="btn btn-primary" style="width: 100%; border: none; padding: 8px; border-radius: 999px; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: white; font-weight: bold; cursor: pointer; transition: all 0.2s; font-size: 12px;">Mua ngay</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}

// Buy Now helper
async function buyNow(event, productId) {
  const userStr = localStorage.getItem('currentUser');
  if (!userStr) {
    showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
    setTimeout(() => { window.location.href = '/login.html'; }, 1500);
    return;
  }

  const btn = event.target;
  btn.disabled = true;

  try {
    const res = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    
    if (res.ok) {
      window.location.href = '/checkout.html';
    } else {
      const data = await res.json();
      showToast(data.message || 'Không thể thực hiện mua ngay.', 'error');
      btn.disabled = false;
    }
  } catch (error) {
    console.error('Error in buy now:', error);
    showToast('Lỗi kết nối máy chủ.', 'error');
    btn.disabled = false;
  }
}

function renderPagination(totalPages, currentPage) {
  const container = document.getElementById('pagination-container');
  if (!container) return;
  
  if (totalPages <= 1) {
    container.innerHTML = '';
    return;
  }
  
  let html = '';
  for (let i = 1; i <= totalPages; i++) {
    const activeClass = i === currentPage ? 'active' : '';
    html += `<button class="page-btn ${activeClass}" onclick="loadProducts(${i})">${i}</button>`;
  }
  container.innerHTML = html;
}

function setupFilters() {
  const searchBtn = document.getElementById('search-btn');
  const sortSelect = document.getElementById('sort-select');
  const filterBoxes = document.querySelectorAll('.category-filter');
  const priceBtn = document.getElementById('apply-price-btn');
  
  if (searchBtn) {
    searchBtn.addEventListener('click', () => loadProducts(1));
  }
  
  if (sortSelect) {
    sortSelect.addEventListener('change', () => loadProducts(1));
  }
  
  filterBoxes.forEach(box => {
    box.addEventListener('change', () => loadProducts(1));
  });
  
  if (priceBtn) {
    priceBtn.addEventListener('click', () => loadProducts(1));
  }
}

function flyToCart(event, imgSrc) {
  const target = event.target;
  const cartIcon = document.querySelector('.cart-icon');
  if (!cartIcon || !imgSrc) return;

  const rect = target.getBoundingClientRect();
  const cartRect = cartIcon.getBoundingClientRect();

  const img = document.createElement('img');
  img.src = imgSrc;
  img.style.position = 'fixed';
  img.style.top = rect.top + 'px';
  img.style.left = rect.left + 'px';
  img.style.width = '40px';
  img.style.height = '40px';
  img.style.borderRadius = '50%';
  img.style.objectFit = 'cover';
  img.style.zIndex = '99999';
  img.style.transition = 'all 0.8s cubic-bezier(0.2, 1, 0.3, 1)';
  document.body.appendChild(img);

  setTimeout(() => {
      img.style.top = cartRect.top + 10 + 'px';
      img.style.left = cartRect.left + 10 + 'px';
      img.style.width = '20px';
      img.style.height = '20px';
      img.style.opacity = '0.5';
  }, 10);

  setTimeout(() => {
      img.remove();
      cartIcon.style.transform = 'scale(1.2)';
      setTimeout(() => cartIcon.style.transform = 'scale(1)', 200);
  }, 800);
}

// Quick Add to Cart helper
async function quickAddToCart(event, productId, imgSrc) {
  const userStr = localStorage.getItem('currentUser');
  if (!userStr) {
    showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
    setTimeout(() => { window.location.href = '/login.html'; }, 1500);
    return;
  }
  
  const btn = event.target;
  const originalText = btn.innerText;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Đang thêm...';
  btn.disabled = true;

  try {
    const res = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    const data = await res.json();
    
    if (res.ok && data.success) {
      flyToCart(event, imgSrc);
      showToast('Đã thêm sản phẩm vào giỏ hàng!', 'success');
      
      // Update cart count icon safely
      if(typeof syncCartCountWithServer === 'function') {
        syncCartCountWithServer();
      }
      
    } else {
      showToast(data.message || 'Không thể thêm sản phẩm.', 'error');
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    showToast('Lỗi kết nối máy chủ.', 'error');
  } finally {
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}

function renderPagination(totalPages, currentPage) {
  const container = document.getElementById('pagination-container');
  if (!container) return;
  
  if (totalPages <= 1) {
    container.innerHTML = '';
    return;
  }
  
  let html = '';
  for (let i = 1; i <= totalPages; i++) {
    const activeClass = i === currentPage ? 'active' : '';
    html += `<button class="page-btn ${activeClass}" onclick="loadProducts(${i})">${i}</button>`;
  }
  container.innerHTML = html;
}

function setupFilters() {
  const searchBtn = document.getElementById('search-btn');
  const sortSelect = document.getElementById('sort-select');
  const filterBoxes = document.querySelectorAll('.category-filter');
  const priceBtn = document.getElementById('apply-price-btn');
  
  if (searchBtn) {
    searchBtn.addEventListener('click', () => loadProducts(1));
  }
  
  if (sortSelect) {
    sortSelect.addEventListener('change', () => loadProducts(1));
  }
  
  filterBoxes.forEach(box => {
    box.addEventListener('change', () => loadProducts(1));
  });
  
  if (priceBtn) {
    priceBtn.addEventListener('click', () => loadProducts(1));
  }
}

function flyToCart(event, imgSrc) {
  const target = event.target;
  const cartIcon = document.querySelector('.cart-icon');
  if (!cartIcon || !imgSrc) return;

  const rect = target.getBoundingClientRect();
  const cartRect = cartIcon.getBoundingClientRect();

  const img = document.createElement('img');
  img.src = imgSrc;
  img.style.position = 'fixed';
  img.style.top = rect.top + 'px';
  img.style.left = rect.left + 'px';
  img.style.width = '40px';
  img.style.height = '40px';
  img.style.borderRadius = '50%';
  img.style.objectFit = 'cover';
  img.style.zIndex = '99999';
  img.style.transition = 'all 0.8s cubic-bezier(0.2, 1, 0.3, 1)';
  document.body.appendChild(img);

  setTimeout(() => {
      img.style.top = cartRect.top + 10 + 'px';
      img.style.left = cartRect.left + 10 + 'px';
      img.style.width = '20px';
      img.style.height = '20px';
      img.style.opacity = '0.5';
  }, 10);

  setTimeout(() => {
      img.remove();
      cartIcon.style.transform = 'scale(1.2)';
      setTimeout(() => cartIcon.style.transform = 'scale(1)', 200);
  }, 800);
}

// Quick Add to Cart helper
async function quickAddToCart(event, productId, imgSrc) {
  const userStr = localStorage.getItem('currentUser');
  if (!userStr) {
    showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
    setTimeout(() => { window.location.href = '/login.html'; }, 1500);
    return;
  }
  
  const btn = event.target;
  const originalText = btn.innerText;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Đang thêm...';
  btn.disabled = true;

  try {
    const res = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    const data = await res.json();
    
    if (res.ok && data.success) {
      flyToCart(event, imgSrc);
      showToast('Đã thêm sản phẩm vào giỏ hàng!', 'success');
      
      // Update cart count icon safely
      const countElement = document.getElementById("cart-count");
      if(countElement) {
        countElement.innerText = parseInt(countElement.innerText) + 1;
      }
      
    } else {
      showToast(data.message || 'Không thể thêm sản phẩm.', 'error');
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    showToast('Lỗi kết nối máy chủ.', 'error');
  } finally {
    btn.innerHTML = originalText;
    btn.disabled = false;
  }
}
