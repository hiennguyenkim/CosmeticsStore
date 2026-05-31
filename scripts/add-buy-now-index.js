const fs = require('fs');
let html = fs.readFileSync('views/index.html', 'utf8');

// Find the "Xem chi tiết" buttons and add a "Mua ngay" button next to them
// We convert the single button into a grid of 2 buttons
const regex = /<button onclick="window\.location\.href='\/chi-tiet-san-pham\.html\?id=(\d+)'">🛒 Xem chi tiết<\/button>/g;

html = html.replace(regex, (match, id) => {
    return `
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 10px;">
            <button onclick="event.stopPropagation(); window.location.href='/chi-tiet-san-pham.html?id=${id}'" style="width: 100%; border: 1.5px solid var(--primary); padding: 8px; border-radius: 999px; background: white; color: var(--primary); font-weight: bold; cursor: pointer; font-size: 11px;">Chi tiết</button>
            <button onclick="event.stopPropagation(); buyNowIndex(event, '${id}')" style="width: 100%; border: none; padding: 8px; border-radius: 999px; background: linear-gradient(135deg, var(--primary), var(--primary-dark)); color: white; font-weight: bold; cursor: pointer; font-size: 11px;">Mua ngay</button>
        </div>
    `;
});

// Add buyNowIndex function to main.js or index.html script block
// Since index.html doesn't have a dedicated script block for this, we add it to main.js for global use

fs.writeFileSync('views/index.html', html, 'utf8');
console.log('Added Buy Now buttons to index.html');
