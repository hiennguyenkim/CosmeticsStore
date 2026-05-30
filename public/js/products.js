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
  
  if (categories.length > 0) {
    url += `&category=${categories[0]}`;
  }
  
  try {
    const res = await fetch(url);
    const data = await res.json();
    
    if (res.ok) {
      renderProductGrid(data.products);
      renderPagination(data.totalPages, data.currentPage);
    }
  } catch (error) {
    console.error('Error loading products:', error);
  }
}

function renderProductGrid(products) {
  const grid = document.getElementById('product-grid');
  if (!grid) return;
  
  if (products.length === 0) {
    grid.innerHTML = '<div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">Không tìm thấy sản phẩm nào phù hợp.</div>';
    return;
  }
  
  grid.innerHTML = products.map(product => {
    const mainImg = product.images[0] || 'https://via.placeholder.com/220';
    const oldPriceHtml = product.oldPrice 
      ? `<span class="product-card-old-price">${formatPrice(product.oldPrice)}</span>` 
      : '';
      
    const ratingHtml = product.reviewCount > 0
      ? `⭐ ${product.stars} <span>(${product.reviewCount} đánh giá)</span>`
      : 'Chưa có đánh giá';
      
    const featuredBadge = product.isFeatured
      ? '<span class="badge-featured">Bán chạy</span>'
      : '';

    return `
      <div class="product-card">
        ${featuredBadge}
        <a href="/products/${product.slug}">
          <img src="${mainImg}" alt="${product.name}" class="product-card-img">
        </a>
        <div class="product-card-info">
          <div class="product-card-category">${product.category}</div>
          <a href="/products/${product.slug}">
            <h3 class="product-card-title">${product.name}</h3>
          </a>
          <div class="product-card-rating">
            ${ratingHtml}
          </div>
          <div class="product-card-price-row">
            <span class="product-card-price">${formatPrice(product.price)}</span>
            ${oldPriceHtml}
          </div>
          <button onclick="quickAddToCart('${product._id}')" class="btn btn-primary product-card-btn">Thêm vào giỏ</button>
        </div>
      </div>
    `;
  }).join('');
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

// Quick Add to Cart helper
async function quickAddToCart(productId) {
  if (!currentUser) {
    showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
    setTimeout(() => { window.location.href = '/login'; }, 1000);
    return;
  }
  
  try {
    const res = await fetch('/api/cart/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity: 1 }),
    });
    const data = await res.json();
    
    if (res.ok) {
      showToast('Đã thêm sản phẩm vào giỏ hàng!', 'success');
      updateCartCount();
    } else {
      showToast(data.message || 'Không thể thêm sản phẩm.', 'error');
    }
  } catch (error) {
    console.error('Error adding to cart:', error);
    showToast('Lỗi kết nối máy chủ.', 'error');
  }
}
