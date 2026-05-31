const fs = require('fs');
const path = require('path');
const viewsDir = path.join(__dirname, '../views');
const files = fs.readdirSync(viewsDir).filter(f => f.endsWith('.html'));

const bottomNav = `
    <!-- Mobile Bottom Nav -->
    <nav class="mobile-bottom-nav">
        <ul>
            <li><a href="/index.html"><span class="nav-icon">🏠</span>Trang chủ</a></li>
            <li><a href="/products.html"><span class="nav-icon">🌿</span>Sản phẩm</a></li>
            <li><a href="/gio-hang.html"><span class="nav-icon">🛒</span>Giỏ hàng</a></li>
            <li><a href="/login.html"><span class="nav-icon">👤</span>Tài khoản</a></li>
        </ul>
    </nav>
`;

let count = 0;
files.forEach(file => {
  const filePath = path.join(viewsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  if (!content.includes('mobile-bottom-nav') && content.includes('</body>')) {
    content = content.replace('</body>', bottomNav + '\n</body>');
    fs.writeFileSync(filePath, content, 'utf8');
    count++;
  }
});
console.log('Added bottom nav to ' + count + ' views');
