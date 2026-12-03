const sharp = require('sharp');
const fs = require('fs');
const path = require('path');
(async () => {
  const files = fs.readdirSync('public/images').filter(f=>f.endsWith('.jpg')).sort();
  const thumbs = await Promise.all(files.map(async f => {
    const buf = await sharp(path.join('public/images',f)).resize(300,220,{fit:'cover'}).toBuffer();
    return {f,buf};
  }));
  const cols=4, w=300,h=220,label=28;
  const rows=Math.ceil(thumbs.length/cols);
  const comps=[];
  thumbs.forEach((t,i)=>{ const x=(i%cols)*w, y=Math.floor(i/cols)*(h+label); comps.push({input:t.buf,left:x,top:y}); comps.push({input:Buffer.from(`<svg width="${w}" height="${label}"><rect width="100%" height="100%" fill="#111"/><text x="8" y="19" font-family="Arial" font-size="14" fill="white">${t.f}</text></svg>`),left:x,top:y+h}); });
  await sharp({create:{width:cols*w,height:rows*(h+label),channels:3,background:'#222'}}).composite(comps).jpeg({quality:80}).toFile('contact.jpg');
})();
