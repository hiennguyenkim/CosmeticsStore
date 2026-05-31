const fs = require('fs');
const path = require('path');
const viewsDir = path.join(__dirname, '../views');
const files = fs.readdirSync(viewsDir).filter(f => f.endsWith('.html'));

const socketScript = '<script src="/socket.io/socket.io.js"></script>\n</body>';

files.forEach(file => {
  const filePath = path.join(viewsDir, file);
  let content = fs.readFileSync(filePath, 'utf8');
  if (!content.includes('socket.io/socket.io.js') && content.includes('</body>')) {
    content = content.replace('</body>', socketScript);
    fs.writeFileSync(filePath, content, 'utf8');
  }
});
console.log('Injected socket.io to views');
