document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("product-detail");
    if (!container) return;

    try {
        // Fetch các sản phẩm thuộc danh mục chăm sóc tóc (cham-soc-toc)
        const res = await fetch('/api/products?category=cham-soc-toc');
        const data = await res.json();
        
        if (data.success && data.products.length > 0) {
            const product = data.products[0]; // Chọn sản phẩm đầu tiên làm nổi bật
            const benefitsHtml = (product.benefits || []).map(item =>
                `<span class="opt">${item}</span>`
            ).join("");

            container.innerHTML = `
                <div class="category-main">
                    <img src="${product.image}" alt="${product.name}">
                    <div class="category-info">
                        <span class="category-label">
                            Danh mục: Chăm sóc tóc
                        </span>
                        <h3>${product.name}</h3>
                        <div class="category-price">
                            ${product.price.toLocaleString('vi-VN')}đ
                            ${product.oldPrice ? `<del>${product.oldPrice.toLocaleString('vi-VN')}đ</del>` : ''}
                        </div>
                        <div class="info-block">
                            <h4>MÔ TẢ SẢN PHẨM</h4>
                            <p>${product.description || 'Chưa có mô tả chi tiết.'}</p>
                        </div>
                        <div class="info-block">
                            <h4>THÀNH PHẦN CHÍNH</h4>
                            <p>${product.ingredients || 'Thành phần hoàn toàn từ thiên nhiên lành tính.'}</p>
                        </div>
                        <div class="info-block">
                            <h4>CÔNG DỤNG NỔI BẬT</h4>
                            <div class="options-grid">
                                ${benefitsHtml || '<span class="opt">Dưỡng ẩm tự nhiên</span><span class="opt">Ngăn rụng tóc</span><span class="opt">Mượt tóc</span>'}
                            </div>
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 25px; width: 100%;">
                            <button class="signin" style="background: white; border: 2px solid var(--primary); color: var(--primary); height: 50px; font-size: 16px; box-shadow: none;" onclick="quickAddToCart(event, '${product._id}', '${product.image}')">
                                🛒 GIỎ HÀNG
                            </button>
                            <button class="signin" style="height: 50px; font-size: 16px;" onclick="buyNowDetail('${product._id}')">
                                MUA NGAY
                            </button>
                        </div>
                    </div>
                </div>
            `;

            // Cập nhật sản phẩm liên quan
            const relatedContainer = document.querySelector('.category-related');
            if (relatedContainer) {
                relatedContainer.innerHTML = '';
                // Lọc bỏ sản phẩm nổi bật hiện tại
                const filtered = data.products.filter(p => p._id !== product._id).slice(0, 5);
                if (filtered.length === 0) {
                    relatedContainer.innerHTML = '<p style="font-size:13px;color:#888;font-style:italic;">Không có sản phẩm nào khác cùng danh mục.</p>';
                } else {
                    filtered.forEach(p => {
                        relatedContainer.innerHTML += `
                            <a href="/chi-tiet-san-pham.html?id=${p._id}">
                                <img src="${p.image}" alt="${p.name}">
                                <span>${p.name}</span>
                            </a>
                        `;
                    });
                }
            }
        } else {
            container.innerHTML = `<h2>Chưa có sản phẩm Chăm sóc tóc nào trên hệ thống.</h2>`;
        }
    } catch (err) {
        console.error("Lỗi nạp sản phẩm Chăm sóc tóc:", err);
        container.innerHTML = `<h2>Không thể tải thông tin sản phẩm.</h2>`;
    }
});

async function buyNowDetail(productId) {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
        showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
        setTimeout(() => { window.location.href = '/login.html'; }, 1000);
        return;
    }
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
            showToast(data.message || 'Không thể mua ngay.', 'error');
        }
    } catch (e) {
        console.error(e);
        showToast('Lỗi kết nối máy chủ.', 'error');
    }
}
