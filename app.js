const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const canvas=$('#previewCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),original=document.createElement('canvas'),octx=original.getContext('2d',{willReadFrequently:true});
const makeMask=()=>{const c=document.createElement('canvas');return {canvas:c,ctx:c.getContext('2d',{willReadFrequently:true})}};
const masks={hijab:makeMask(),clothes:makeMask(),protect:makeMask()};
let photo=null,activePart='hijab',activeTool='brush',painting=false,brush=24,zoom=1,showOriginal=false;
const selectedColors={hijab:'#765b91',clothes:'#26354d'};
const palette=['#171717','#f2f0eb','#26354d','#777b83','#a63845','#80583c','#42634b','#4383bb','#765b91','#d6a7a0','#d6b85c','#b9c4ce'];
function message(t){$('#message').textContent=t}
function swatches(target,part){$(target).innerHTML=palette.map(c=>'<button class="swatch '+(selectedColors[part]===c?'selected':'')+'" style="background:'+c+'" data-color="'+c+'" aria-label="Pilih warna '+c+'"></button>').join('');$$(target+' .swatch').forEach(b=>b.onclick=()=>{selectedColors[part]=b.dataset.color;$(part==='hijab'?'#hijabColor':'#clothesColor').value=b.dataset.color;swatches(target,part);draw()})}
swatches('#hijabSwatches','hijab');swatches('#clothesSwatches','clothes');
function resetMasks(w,h){for(const item of Object.values(masks)){item.canvas.width=w;item.canvas.height=h;item.ctx.clearRect(0,0,w,h)}}
async function setPhoto(file){
 if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)){message('Pilih file JPG, PNG, atau WEBP.');return}
 message('Membuka foto asli tanpa mengubah resolusinya…');
 try{
  let bitmap;
  if('createImageBitmap' in window) bitmap=await createImageBitmap(file,{imageOrientation:'from-image'});
  else {const url=URL.createObjectURL(file);bitmap=await new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>{URL.revokeObjectURL(url);resolve(im)};im.onerror=reject;im.src=url})}
  const w=bitmap.width,h=bitmap.height;
  if(!w||!h)throw new Error('Dimensi foto tidak terbaca.');
  canvas.width=original.width=w;canvas.height=original.height=h;resetMasks(w,h);
  octx.clearRect(0,0,w,h);octx.drawImage(bitmap,0,0,w,h);if(bitmap.close)bitmap.close();
  photo={width:w,height:h,name:file.name,type:file.type};
  $('#emptyState').hidden=true;canvas.hidden=false;
  $('#imageStatus').textContent=w.toLocaleString('id-ID')+' × '+h.toLocaleString('id-ID')+' px · resolusi asli';
  $('#applyBtn').disabled=false;$('#changePhotoBtn').disabled=false;$('#downloadBtn').disabled=false;$('#compareBtn').disabled=false;
  $('#selectionStatus').textContent='Seleksi kerudung aktif · kuas';zoom=1;canvas.style.transform='';$('#zoomLabel').textContent='100%';showOriginal=false;$('#compareBtn').textContent='Lihat asli';draw();
  message('Foto dibuka pada dimensi asli. Tandai hanya kerudung atau pakaian; gunakan Lindungi pada kulit/wajah/tangan bila seleksi mendekat.');
 }catch(err){message('Foto gagal dibuka pada resolusi penuh di browser ini. Tidak ada penurunan resolusi otomatis. Coba foto lebih kecil atau browser/perangkat dengan memori lebih besar.');console.error(err)}
}
function draw(){
 if(!photo)return;
 ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(original,0,0);
 if(showOriginal)return;
 const image=ctx.getImageData(0,0,canvas.width,canvas.height),d=image.data;
 const h=masks.hijab.ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const c=masks.clothes.ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const p=masks.protect.ctx.getImageData(0,0,canvas.width,canvas.height).data;
 const colors={hijab:selectedColors.hijab,clothes:selectedColors.clothes};
 const rgb={};for(const k of ['hijab','clothes']){const x=colors[k];rgb[k]=[parseInt(x.slice(1,3),16),parseInt(x.slice(3,5),16),parseInt(x.slice(5,7),16)]}
 for(let i=0;i<d.length;i+=4){
  const protection=p[i+3]/255;if(protection>=.999)continue;
  const ah=(h[i+3]/255)*(1-protection),ac=(c[i+3]/255)*(1-protection);
  const a=Math.min(1,ah+ac);if(a<=0)continue;
  const lum=(d[i]*.299+d[i+1]*.587+d[i+2]*.114)/255;
  const r=(rgb.hijab[0]*ah+rgb.clothes[0]*ac)/(ah+ac),g=(rgb.hijab[1]*ah+rgb.clothes[1]*ac)/(ah+ac),b=(rgb.hijab[2]*ah+rgb.clothes[2]*ac)/(ah+ac);
  const tint=.58*a;d[i]=d[i]*(1-tint)+(r*lum)*tint;d[i+1]=d[i+1]*(1-tint)+(g*lum)*tint;d[i+2]=d[i+2]*(1-tint)+(b*lum)*tint;
 }
 ctx.putImageData(image,0,0);
}
function pointer(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
function activeMask(){return activeTool==='protect'?masks.protect:masks[activePart]}
function paintAt(p,first=false){
 const target=activeMask().ctx;target.save();target.globalCompositeOperation=activeTool==='erase'?'destination-out':'source-over';target.fillStyle='white';target.strokeStyle='white';target.lineWidth=brush;target.lineCap='round';target.lineJoin='round';
 if(first){target.beginPath();target.arc(p.x,p.y,brush/2,0,Math.PI*2);target.fill();target.beginPath();target.moveTo(p.x,p.y)}else{target.lineTo(p.x,p.y);target.stroke();target.beginPath();target.moveTo(p.x,p.y)}
 target.restore();draw()
}
canvas.addEventListener('pointerdown',e=>{if(!photo||showOriginal)return;painting=true;canvas.setPointerCapture(e.pointerId);const p=pointer(e);const t=activeMask().ctx;t.beginPath();t.moveTo(p.x,p.y);paintAt(p,true)});
canvas.addEventListener('pointermove',e=>{if(painting)paintAt(pointer(e))});
function stopPaint(){painting=false;for(const x of Object.values(masks))x.ctx.beginPath()}
canvas.addEventListener('pointerup',stopPaint);canvas.addEventListener('pointercancel',stopPaint);canvas.addEventListener('lostpointercapture',stopPaint);
function setPart(part){activePart=part;$$('.part').forEach(b=>b.classList.toggle('active',b.dataset.part===part));$('#hijabPanel').hidden=part!=='hijab';$('#clothesPanel').hidden=part!=='clothes';$('#selectionStatus').textContent='Seleksi '+(part==='hijab'?'kerudung':'pakaian')+' dengan kuas';}
$$('.part').forEach(b=>b.onclick=()=>setPart(b.dataset.part));
$('#hijabColor').oninput=e=>{selectedColors.hijab=e.target.value;swatches('#hijabSwatches','hijab');draw()};
$('#clothesColor').oninput=e=>{selectedColors.clothes=e.target.value;swatches('#clothesSwatches','clothes');draw()};
$$('.outfit').forEach(b=>b.onclick=()=>{$$('.outfit').forEach(x=>x.classList.remove('active'));b.classList.add('active');message('Kategori '+b.dataset.outfit+' dipilih. Penggantian bentuk pakaian realistis belum aktif; pilihan ini belum mengubah bentuk foto.')});
$('#uploadBtn').onclick=$('#changePhotoBtn').onclick=()=>$('#photoInput').click();$('#photoInput').onchange=e=>{setPhoto(e.target.files[0]);e.target.value=''};
$('#brushBtn').onclick=()=>{activeTool='brush';$('#brushBtn').classList.add('active');$('#eraseBtn').classList.remove('active');$('#protectBtn').classList.remove('active');$('#selectionStatus').textContent='Kuas: tambah seleksi '+(activePart==='hijab'?'kerudung':'pakaian')};
$('#eraseBtn').onclick=()=>{activeTool='erase';$('#eraseBtn').classList.add('active');$('#brushBtn').classList.remove('active');$('#protectBtn').classList.remove('active');$('#selectionStatus').textContent='Penghapus: hapus seleksi bagian aktif'};
$('#protectBtn').onclick=()=>{activeTool='protect';$('#protectBtn').classList.add('active');$('#brushBtn').classList.remove('active');$('#eraseBtn').classList.remove('active');$('#selectionStatus').textContent='Lindungi: area ini tidak akan diwarnai'};
$('#brushSize').oninput=e=>{brush=+e.target.value;$('#brushSizeLabel').textContent=brush+' px'};
$('#clearMaskBtn').onclick=()=>{const target=activeTool==='protect'?masks.protect:masks[activePart];target.ctx.clearRect(0,0,canvas.width,canvas.height);draw();message(activeTool==='protect'?'Area lindungi dibersihkan.':'Seleksi '+(activePart==='hijab'?'kerudung':'pakaian')+' dibersihkan.')};
$('#applyBtn').onclick=()=>{if(!photo)return;draw();message('Pratinjau diterapkan. Periksa seluruh tepi seleksi dan pastikan wajah, tangan, kulit, serta tubuh tidak ikut terseleksi sebelum mengunduh.')};
$('#compareBtn').onclick=()=>{showOriginal=!showOriginal;$('#compareBtn').textContent=showOriginal?'Kembali ke edit':'Lihat asli';draw()};
$('#downloadBtn').onclick=()=>{if(!photo)return;draw();canvas.toBlob(blob=>{if(!blob){message('Ekspor PNG gagal. Browser mungkin kehabisan memori.');return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.download='vanndik-dressup-edit.png';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);message('PNG berhasil dibuat pada '+photo.width+' × '+photo.height+' px. Foto sumber tidak ditimpa.')},'image/png')};
$('#zoomIn').onclick=()=>{zoom=Math.min(2,zoom+.1);$('#zoomLabel').textContent=Math.round(zoom*100)+'%';canvas.style.transform='scale('+zoom+')'};
$('#zoomOut').onclick=()=>{zoom=Math.max(.5,zoom-.1);$('#zoomLabel').textContent=Math.round(zoom*100)+'%';canvas.style.transform='scale('+zoom+')'};
$('#fitBtn').onclick=()=>{zoom=1;canvas.style.transform='';$('#zoomLabel').textContent='100%'};
$('#resetBtn').onclick=()=>{if(!photo)return;resetMasks(canvas.width,canvas.height);selectedColors.hijab='#765b91';selectedColors.clothes='#26354d';$('#hijabColor').value=selectedColors.hijab;$('#clothesColor').value=selectedColors.clothes;swatches('#hijabSwatches','hijab');swatches('#clothesSwatches','clothes');draw();message('Semua edit direset. Foto sumber tetap utuh.')};
$('#garmentInput').onchange=e=>{let count=0;for(const file of e.target.files){if(!file.type.startsWith('image/'))continue;const url=URL.createObjectURL(file),im=document.createElement('img');im.src=url;im.className='garment-thumb';im.title=file.name;$('#garmentList').append(im);count++}message(count+' referensi ditampilkan dalam katalog sesi. Belum digunakan untuk mengganti pakaian secara otomatis.')};
const dz=$('#dropzone');['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.style.borderColor='#b89bfa'}));['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.style.borderColor=''}));dz.addEventListener('drop',e=>setPhoto(e.dataTransfer.files[0]));
