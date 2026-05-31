const fs = require('fs');
let html = fs.readFileSync('views/index.html', 'utf8');

// Use a more robust approach to replace the article tag
// We look for the article tag and then find the subsequent ID
const regex = /<article class="product-card">([\s\S]*?)href="chi-tiet-san-pham\.html\?id=(\d+)"/g;
html = html.replace(regex, (match, inner, id) => {
    return `<article class="product-card" onclick="window.location.href='/chi-tiet-san-pham.html?id=${id}'" style="cursor: pointer;">${inner}href="chi-tiet-san-pham.html?id=${id}"`;
});

fs.writeFileSync('views/index.html', html, 'utf8');
console.log('Fixed product cards in index.html');
