const fs = require('fs');
let code = fs.readFileSync('server.js', 'utf8');
const index = code.indexOf('// Hàm gieo dữ liệu mặc định (Database Seeder)');
if(index !== -1) {
    const newEnd = `
// Kết nối Cơ sở dữ liệu và Khởi động Server
const PORT = process.env.PORT || 3000;

connectDB().then(() => {
    app.listen(PORT, () => {
        console.log('==================================================');
        console.log('LÁ XANH COSMETICS SERVER IS RUNNING ON PORT ' + PORT);
        console.log('Local Access URL: http://localhost:' + PORT);
        console.log('Press Ctrl+C to terminate the server');
        console.log('==================================================');
    });
});
`;
    code = code.substring(0, index) + newEnd;
    fs.writeFileSync('server.js', code, 'utf8');
    console.log('Successfully cleaned server.js');
}
