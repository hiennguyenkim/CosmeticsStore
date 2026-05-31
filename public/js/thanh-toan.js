const user = JSON.parse(localStorage.getItem("currentUser"));

document.addEventListener("DOMContentLoaded", () => {
    if (user) {
        // Pre-fill user data
        const nameInput = document.getElementById("name");
        const phoneInput = document.getElementById("phone");
        const addressInput = document.getElementById("address");

        if (nameInput) nameInput.value = user.name || "";
        if (phoneInput) phoneInput.value = user.phone || "";
        if (addressInput) addressInput.value = user.address || "";
    }
});

async function saveOrder() {
    const name = document.getElementById("name").value.trim();
    const phone = document.getElementById("phone").value.trim();
    const address = document.getElementById("address").value.trim();

    if (!name || !phone || !address) {
        // Since main.js is loaded dynamically or not loaded, we can trigger showToast
        // We make sure to check if showToast is available, else we alert
        if (typeof showToast === 'function') {
            showToast("Vui lòng điền đầy đủ họ tên, SĐT và địa chỉ giao hàng!", "warning");
        } else {
            alert("Vui lòng điền đầy đủ họ tên, SĐT và địa chỉ giao hàng!");
        }
        return;
    }

    try {
        const res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullname: name, phone, address })
        });
        const data = await res.json();
        if (data.success) {
            if (typeof showToastOnNextPage === 'function') {
                showToastOnNextPage("Đặt hàng thành công! Đang chuyển hướng về trang cá nhân...", "success");
            } else {
                alert("Đặt hàng thành công!");
            }
            // Clear checkout cart in localStorage if there's any
            localStorage.removeItem('cart');
            window.location.href = '/user-dashboard.html';
        } else {
            if (typeof showToast === 'function') {
                showToast(data.message, "error");
            } else {
                alert(data.message);
            }
        }
    } catch (err) {
        if (typeof showToast === 'function') {
            showToast("Lỗi kết nối máy chủ khi đặt hàng!", "error");
        } else {
            alert("Lỗi kết nối đặt hàng!");
        }
    }
}