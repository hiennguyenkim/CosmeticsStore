const generateSlug = (text) => {
  if (!text) return '';
  let str = text.toLowerCase();
  
  // Convert Vietnamese accents
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, 'a');
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, 'e');
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, 'i');
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, 'o');
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, 'u');
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, 'y');
  str = str.replace(/đ/g, 'd');
  
  // Remove special characters
  str = str.replace(/[^a-z0-9 -]/g, '');
  // Replace spaces and multiple hyphens
  str = str.replace(/\s+/g, '-');
  str = str.replace(/-+/g, '-');
  // Trim hyphens
  str = str.trim().replace(/^-+|-+$/g, '');
  
  // Append a small random key to guarantee uniqueness
  const suffix = Math.random().toString(36).substring(2, 6);
  return `${str}-${suffix}`;
};

module.exports = generateSlug;
