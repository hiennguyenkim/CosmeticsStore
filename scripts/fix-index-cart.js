const fs = require('fs');
let html = fs.readFileSync('views/index.html', 'utf8');
html = html.replace(/<button onclick="addToCart\('[^]+',\s*'[^]+'\)">[\s\n]*🛒 Mua ngay[\s\n]*<\/button>/g, '<button onclick="window.location.href=\'/products\'">🛒 Xem chi tiết</button>');
fs.writeFileSync('views/index.html', html, 'utf8');
