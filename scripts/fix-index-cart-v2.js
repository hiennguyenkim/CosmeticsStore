const fs = require('fs');
let html = fs.readFileSync('views/index.html', 'utf8');

// Replace all variations of addToCart in index.html
html = html.replace(/<button onclick="addToCart\('Tinh Chất Bí Đao', '249\.000đ'\)">\s*🛒 Mua ngay \s*<\/button>/g, '<button onclick="window.location.href=\'/chi-tiet-san-pham.html?id=1\'">🛒 Xem chi tiết</button>');
html = html.replace(/<button onclick="addToCart\('Kem Dưỡng Ẩm', '189\.000đ'\)">🛒 Mua ngay<\/button>/g, '<button onclick="window.location.href=\'/chi-tiet-san-pham.html?id=2\'">🛒 Xem chi tiết</button>');
html = html.replace(/<button onclick="addToCart\('Dầu Gội Thảo Mộc', '159\.000đ'\)">🛒 Mua ngay \s*<\/button>/g, '<button onclick="window.location.href=\'/chi-tiet-san-pham.html?id=3\'">🛒 Xem chi tiết</button>');
html = html.replace(/<button onclick="addToCart\('Sữa Tắm Thiên Nhiên', '139\.000đ'\)">🛒 Mua ngay \s*<\/button>/g, '<button onclick="window.location.href=\'/chi-tiet-san-pham.html?id=5\'">🛒 Xem chi tiết</button>');

fs.writeFileSync('views/index.html', html, 'utf8');
