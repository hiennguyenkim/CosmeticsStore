const params = new URLSearchParams(window.location.search);
const id = params.get("id");
console.log("ID sản phẩm:", id);

const container = document.getElementById("product-detail");

async function loadProductDetail() {
    if (!id) {
        container.innerHTML = `<h2>Vui lòng chọn sản phẩm để xem chi tiết</h2>`;
        return;
    }

    try {
        const res = await fetch(`/api/products/${id}`);
        const data = await res.json();
        if (data.success && data.product) {
            const product = data.product;
            const benefitsHtml = (product.benefits || []).map(item =>
                `<span class="opt">${item}</span>`
            ).join("");

            let categoryText = 'Sản phẩm khác';
            if (product.category === 'duong-da') categoryText = 'Dưỡng da mặt';
            else if (product.category === 'cham-soc-toc') categoryText = 'Chăm sóc tóc';
            else if (product.category === 'duong-the') categoryText = 'Dưỡng thể cơ thể';

            container.innerHTML = `
                <div class="category-main">
                    <img src="${product.image}" alt="${product.name}">
                    <div class="category-info">
                        <span class="category-label">
                            Danh mục: ${categoryText}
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
                                ${benefitsHtml || '<span class="opt">Dưỡng ẩm tự nhiên</span><span class="opt">Lành tính</span>'}
                            </div>
                        </div>
                        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 25px;">
                            <button class="signin" style="background: white; border: 2px solid var(--primary); color: var(--primary); height: 50px; font-size: 16px; box-shadow: none;" onclick="addToCartDetail(event, '${product._id}', '${product.image}')">
                                🛒 GIỎ HÀNG
                            </button>
                            <button class="signin" style="height: 50px; font-size: 16px;" onclick="buyNowDetail(event, '${product._id}')">
                                MUA NGAY
                            </button>
                        </div>
                    </div>
                </div>
            `;
            // Cập nhật tiêu đề trang động
            document.title = `${product.name} - Lá Xanh Cosmetics`;

            // Nạp thêm sản phẩm liên quan động
            try {
                const relRes = await fetch(`/api/products?category=${product.category}`);
                const relData = await relRes.json();
                if (relData.success && relData.products.length > 0) {
                    const relatedContainer = document.querySelector('.category-related');
                    if (relatedContainer) {
                        relatedContainer.innerHTML = '';
                        // Lọc bỏ sản phẩm hiện tại, lấy tối đa 5 sản phẩm khác
                        const filtered = relData.products.filter(p => p._id !== product._id).slice(0, 5);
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
            } catch (relErr) {
                console.error("Lỗi nạp sản phẩm liên quan:", relErr);
            }
        } else {
            container.innerHTML = `<h2>Không tìm thấy sản phẩm</h2>`;
        }
    } catch (err) {
        console.error("Lỗi nạp chi tiết sản phẩm:", err);
        container.innerHTML = `<h2>Không thể tải thông tin chi tiết sản phẩm. Vui lòng thử lại.</h2>`;
    }
}

async function addToCartDetail(event, productId, imgSrc) {
    if (typeof quickAddToCart === 'function') {
        quickAddToCart(event, productId, imgSrc);
    } else {
        const userStr = localStorage.getItem('currentUser');
        if (!userStr) {
            showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
            setTimeout(() => { window.location.href = '/login.html'; }, 1000);
            return;
        }
        
        let btn = event ? event.target : null;
        let originalText = '';
        if (btn) {
            originalText = btn.innerText;
            btn.innerHTML = 'Đang thêm...';
            btn.disabled = true;
        }
        
        try {
            const res = await fetch('/api/cart/add', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ productId, quantity: 1 }),
            });
            if (res.ok) {
                showToast('Đã thêm vào giỏ hàng thành công!', 'success');
                if(typeof syncCartCountWithServer === 'function') syncCartCountWithServer();
            }
        } catch (e) { 
            console.error(e); 
        } finally {
            if (btn) {
                btn.innerHTML = originalText;
                btn.disabled = false;
            }
        }
    }
}

async function buyNowDetail(event, productId) {
    const userStr = localStorage.getItem('currentUser');
    if (!userStr) {
        showToast('Vui lòng đăng nhập để mua hàng.', 'warning');
        setTimeout(() => { window.location.href = '/login.html'; }, 1000);
        return;
    }
    
    let btn = event ? event.target : null;
    if (btn) btn.disabled = true;
    
    try {
        const res = await fetch('/api/cart/add', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ productId, quantity: 1 }),
        });
        if (res.ok) {
            window.location.href = '/checkout.html';
        } else {
            if (btn) btn.disabled = false;
        }
    } catch (e) { 
        console.error(e); 
        if (btn) btn.disabled = false;
    }
}

document.addEventListener("DOMContentLoaded", loadProductDetail);