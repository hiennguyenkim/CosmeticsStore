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
                            <button class="signin" style="background: white; border: 2px solid var(--primary); color: var(--primary); height: 50px; font-size: 16px; box-shadow: none;" onclick="addToCartDetail('${product._id}', '${product.image}')">
                                🛒 GIỎ HÀNG
                            </button>
                            <button class="signin" style="height: 50px; font-size: 16px;" onclick="buyNowDetail('${product._id}')">
                                MUA NGAY
                            </button>
                        </div>
                    </div>
                </div>
            `;
            // Cập nhật tiêu đề trang động
            document.title = `${product.name} - Lá Xanh Cosmetics`;
        } else {
            container.innerHTML = `<h2>Không tìm thấy sản phẩm</h2>`;
        }
    } catch (err) {
        console.error("Lỗi nạp chi tiết sản phẩm:", err);
        container.innerHTML = `<h2>Không thể tải thông tin chi tiết sản phẩm. Vui lòng thử lại.</h2>`;
    }
}

async function addToCartDetail(productId, imgSrc) {
    if (typeof quickAddToCart === 'function') {
        // Reuse global helper if available
        quickAddToCart({ target: document.querySelector('.signin') }, productId, imgSrc);
    } else {
        // Fallback local logic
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
                showToast('Đã thêm vào giỏ hàng thành công!', 'success');
                if(typeof syncCartCountWithServer === 'function') syncCartCountWithServer();
            }
        } catch (e) { console.error(e); }
    }
}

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
        }
    } catch (e) { console.error(e); }
}

document.addEventListener("DOMContentLoaded", loadProductDetail);