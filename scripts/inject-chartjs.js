const fs = require('fs');
let html = fs.readFileSync('views/admin-dashboard.html', 'utf8');
if(!html.includes('chart.js')) {
    html = html.replace('</head>', '  <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>\n</head>');
    fs.writeFileSync('views/admin-dashboard.html', html, 'utf8');
    console.log('Added Chart.js to admin dashboard');
}
