const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const canvas=$('#previewCanvas'),ctx=canvas.getContext('2d',{willReadFrequently:true}),original=document.createElement('canvas'),octx=original.getContext('2d',{willReadFrequently:true});
const makeMask=()=>{const c=document.createElement('canvas');return {canvas:c,ctx:c.getContext('2d',{willReadFrequently:true})}};
const masks={hijab:makeMask(),clothes:makeMask(),protect:makeMask()};
let photo=null,activePart='hijab',activeTool='auto',painting=false,brush=24,zoom=1,showOriginal=false,showMaskOverlay=true,aiReady=false;
const selectedColors={hijab:'#765b91',clothes:'#26354d'};
function rgbToHsl(rgb){
 const r=rgb[0]/255,g=rgb[1]/255,b=rgb[2]/255,max=Math.max(r,g,b),min=Math.min(r,g,b),delta=max-min;
 let h=0;const l=(max+min)/2;let sat=0;
 if(delta){sat=delta/(1-Math.abs(2*l-1));if(max===r)h=((g-b)/delta)%6;else if(max===g)h=(b-r)/delta+2;else h=(r-g)/delta+4;h=(h*60+360)%360}
 return [h,sat,l];
}
function hslToRgb(h,s,l){
 const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2;
 let r=0,g=0,b=0;
 if(h<60){r=c;g=x}else if(h<120){r=x;g=c}else if(h<180){g=c;b=x}else if(h<240){g=x;b=c}else if(h<300){r=x;b=c}else{r=c;b=x}
 return [(r+m)*255,(g+m)*255,(b+m)*255];
}
const outfitStyles={
 jas:{name:'Jas formal navy',jacket:'#26354d',shirt:'#f4f1e9',tie:'#9a3448',lapel:'#52627b'},
 jasHitam:{name:'Jas hitam + dasi',jacket:'#17191f',shirt:'#f5f2ec',tie:'#7d2636',lapel:'#555963'},
 blazer:{name:'Blazer abu-abu',jacket:'#777b83',shirt:'#f4f1e9',tie:'#26354d',lapel:'#aeb1b8'},
 tuxedo:{name:'Tuxedo',jacket:'#111318',shirt:'#fffdf7',tie:'#17191f',lapel:'#d5d2cb'}
};
let activeOutfit='jas';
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
  photo={width:w,height:h,name:file.name,type:file.type};aiReady=false;
  $('#emptyState').hidden=true;canvas.hidden=false;
  $('#imageStatus').textContent=w.toLocaleString('id-ID')+' × '+h.toLocaleString('id-ID')+' px · resolusi asli';
  $('#applyBtn').disabled=false;$('#changePhotoBtn').disabled=false;$('#downloadBtn').disabled=false;$('#compareBtn').disabled=false;
  $('#selectionStatus').textContent='AI menyiapkan seleksi otomatis…';zoom=1;canvas.style.transform='';$('#zoomLabel').textContent='100%';showOriginal=false;$('#compareBtn').textContent='Lihat asli';draw();
  activeTool='auto';
  $('#brushBtn').classList.remove('active');$('#eraseBtn').classList.remove('active');$('#protectBtn').classList.remove('active');
  message('Foto siap. AI sedang menyiapkan seleksi otomatis kerudung dan pakaian…');
  runAutoSegmentation();
 }catch(err){message('Foto gagal dibuka pada resolusi penuh di browser ini. Tidak ada penurunan resolusi otomatis. Coba foto lebih kecil atau browser/perangkat dengan memori lebih besar.');console.error(err)}
}
async function runAutoSegmentation(){
 if(!photo)return;
 if(!window.VanndikSegmenter){message('Mesin AI gagal dimuat. Periksa koneksi internet lalu muat ulang halaman; kuas hanya tersedia sebagai cadangan.');return;}
 const runPhoto=photo;
 try{
  message('Memuat model AI lokal di browser. Unduhan pertama sekitar 66 MB; foto tidak dikirim ke server…');
  const result=await window.VanndikSegmenter.segment(original,(status)=>message(status));
  if(photo!==runPhoto)return;
  const {labels,width,height,elapsedMs}=result;
  const makeClassMask=(accepted,mode='shrink')=>{
   const c=document.createElement('canvas');c.width=width;c.height=height;
   const cctx=c.getContext('2d'),img=cctx.createImageData(width,height);
   const raw=new Uint8Array(labels.length);
   for(let i=0;i<labels.length;i++)raw[i]=accepted.has(labels[i])?1:0;
   let count=0;
   for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;let keep=raw[i]===1;
    if(mode==='shrink'&&keep){
     // Erode garment edges by one model pixel to suppress uncertain boundary spill.
     for(let dy=-1;dy<=1&&keep;dy++)for(let dx=-1;dx<=1;dx++){
      const xx=x+dx,yy=y+dy;
      if(xx<0||yy<0||xx>=width||yy>=height||!raw[yy*width+xx]){keep=false;break}
     }
    }else if(mode==='protect'&&!keep){
     // Expand skin/face/hair protection by one model pixel to prevent color bleeding onto people.
     for(let dy=-1;dy<=1&&!keep;dy++)for(let dx=-1;dx<=1;dx++){
      const xx=x+dx,yy=y+dy;
      if(xx>=0&&yy>=0&&xx<width&&yy<height&&raw[yy*width+xx]){keep=true;break}
     }
    }
    if(keep){const p=i*4;img.data[p]=255;img.data[p+1]=255;img.data[p+2]=255;img.data[p+3]=255;count++}
   }
   cctx.putImageData(img,0,0);return {canvas:c,count};
  };
  const hijab=makeClassMask(new Set([17]),'shrink');
  const clothes=makeClassMask(new Set([4,5,6,7]),'shrink');
  const protect=makeClassMask(new Set([1,2,3,11,14,15]),'protect');
  const applyMask=(source,target)=>{
   target.ctx.clearRect(0,0,photo.width,photo.height);
   target.ctx.save();target.ctx.imageSmoothingEnabled=false;
   target.ctx.drawImage(source.canvas,0,0,photo.width,photo.height);
   target.ctx.restore();
  };
  applyMask(hijab,masks.hijab);applyMask(clothes,masks.clothes);applyMask(protect,masks.protect);
  aiReady=true;activeTool='auto';activePart='hijab';
  $$('.part').forEach(b=>b.classList.toggle('active',b.dataset.part==='hijab'));
  $('#hijabPanel').hidden=false;$('#clothesPanel').hidden=true;
  $('#brushBtn').classList.remove('active');$('#eraseBtn').classList.remove('active');$('#protectBtn').classList.remove('active');
  $('#selectionStatus').textContent='AI selesai · kerudung '+Math.round(hijab.count/labels.length*100)+'% · pakaian '+Math.round(clothes.count/labels.length*100)+'%';
  draw();
  if(!hijab.count&&!clothes.count)message('AI aktif, tetapi model tidak menemukan kerudung/pakaian yang dikenali. Coba foto satu orang dengan tubuh dan pakaian terlihat jelas.');
  else if(!hijab.count)message('AI mendeteksi pakaian. Kategori kerudung tidak terdeteksi pada foto ini; hasil seleksi pakaian siap diwarnai.');
  else if(!clothes.count)message('AI mendeteksi kerudung. Kategori pakaian tidak terdeteksi pada foto ini; hasil seleksi kerudung siap diwarnai.');
  else message('Seleksi AI selesai dalam '+(elapsedMs/1000).toFixed(1)+' detik. Kerudung dan pakaian sudah dipisahkan otomatis; pilih bagian dan warna.');
 }catch(error){
  aiReady=false;
  console.error('VANNDIK AI segmentation:',error);
  message('AI belum dapat dijalankan: '+(error.message||'kesalahan model atau koneksi')+'. Foto tetap lokal. Seleksi manual lama masih tersedia sebagai cadangan.');
 }
}
let renderBuffer=null,maskBuffers=[];
function draw(fullResolution=false){
 if(!photo)return;
 const w=canvas.width,hgt=canvas.height;
 if(showOriginal){ctx.clearRect(0,0,w,hgt);ctx.drawImage(original,0,0);return}
 const scale=fullResolution?1:Math.min(1,1400/Math.max(w,hgt));
 const rw=Math.max(1,Math.round(w*scale)),rh=Math.max(1,Math.round(hgt*scale));
 if(!renderBuffer)renderBuffer={canvas:document.createElement('canvas'),ctx:null};
 if(!renderBuffer.ctx||renderBuffer.canvas.width!==rw||renderBuffer.canvas.height!==rh){renderBuffer.canvas.width=rw;renderBuffer.canvas.height=rh;renderBuffer.ctx=renderBuffer.canvas.getContext('2d',{willReadFrequently:true})}
 const work=renderBuffer.ctx;
 work.clearRect(0,0,rw,rh);work.drawImage(original,0,0,rw,rh);
 const image=work.getImageData(0,0,rw,rh),d=image.data;
 const getMaskData=(mask,index)=>{
  if(!maskBuffers[index])maskBuffers[index]={canvas:document.createElement('canvas'),ctx:null};
  const b=maskBuffers[index];
  if(!b.ctx||b.canvas.width!==rw||b.canvas.height!==rh){b.canvas.width=rw;b.canvas.height=rh;b.ctx=b.canvas.getContext('2d',{willReadFrequently:true})}
  // Never expand a predicted garment mask: dilation was causing visible color spill.
  // Keep the AI contour conservative and apply only a very light feather for natural edges.
  b.ctx.clearRect(0,0,rw,rh);
  b.ctx.drawImage(mask.canvas,0,0,rw,rh);
  b.ctx.filter='blur(.45px)';
  b.ctx.drawImage(b.canvas,0,0);
  b.ctx.filter='none';
  return b.ctx.getImageData(0,0,rw,rh).data;
 };
 const hm=getMaskData(masks.hijab,0),cm=getMaskData(masks.clothes,1);
 if(!maskBuffers[2])maskBuffers[2]={canvas:document.createElement('canvas'),ctx:null};
 const protectBuffer=maskBuffers[2];
 if(!protectBuffer.ctx||protectBuffer.canvas.width!==rw||protectBuffer.canvas.height!==rh){protectBuffer.canvas.width=rw;protectBuffer.canvas.height=rh;protectBuffer.ctx=protectBuffer.canvas.getContext('2d',{willReadFrequently:true})}
 protectBuffer.ctx.clearRect(0,0,rw,rh);protectBuffer.ctx.drawImage(masks.protect.canvas,0,0,rw,rh);
 const pm=protectBuffer.ctx.getImageData(0,0,rw,rh).data;
 const hexToRgb=x=>[parseInt(x.slice(1,3),16),parseInt(x.slice(3,5),16),parseInt(x.slice(5,7),16)];
 const hijabRgb=hexToRgb(selectedColors.hijab),style=outfitStyles[activeOutfit]||outfitStyles.jas;
 const jacket=hexToRgb(selectedColors.clothes),shirt=hexToRgb(style.shirt),tie=hexToRgb(style.tie),lapel=hexToRgb(style.lapel);
 let minX=rw,minY=rh,maxX=-1,maxY=-1;
 for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){const q=(y*rw+x)*4;if(cm[q+3]>24&&pm[q+3]<245){if(x<minX)minX=x;if(x>maxX)maxX=x;if(y<minY)minY=y;if(y>maxY)maxY=y}}
 const bw=Math.max(1,maxX-minX+1),bh=Math.max(1,maxY-minY+1);
 for(let y=0;y<rh;y++)for(let x=0;x<rw;x++){
  const i=(y*rw+x)*4,protection=pm[i+3]/255;if(protection>=.999)continue;
  const ah=(hm[i+3]/255)*(1-protection),ac=(cm[i+3]/255)*(1-protection);
  if(ah<=0&&ac<=0)continue;
  const lum=Math.max(.28,(d[i]*.299+d[i+1]*.587+d[i+2]*.114)/255);
  let target=hijabRgb,alpha=ah;
  if(ac>0){
   const nx=(x-minX)/bw,ny=(y-minY)/bh,center=Math.abs(nx-.5);
   let garment=jacket;
   const shirtArea=ny<.42&&center<(.075+ny*.18),tieArea=ny<.72&&ny>.12&&center<.025,lapelArea=ny<.55&&center<(.07+ny*.16)&&!shirtArea;
   if(shirtArea)garment=shirt;if(lapelArea)garment=lapel;if(tieArea)garment=tie;
   if(ah>0){target=[(hijabRgb[0]*ah+garment[0]*ac)/(ah+ac),(hijabRgb[1]*ah+garment[1]*ac)/(ah+ac),(hijabRgb[2]*ah+garment[2]*ac)/(ah+ac)];alpha=Math.min(1,ah+ac)}else{target=garment;alpha=ac}
  }
  // Material-aware colorization: preserve source luminance and local folds while replacing hue.
  const sourceR=d[i],sourceG=d[i+1],sourceB=d[i+2];
  const sourceHsl=rgbToHsl([sourceR,sourceG,sourceB]);
  const targetHsl=rgbToHsl(target);
  const sourceY=(sourceR*.2126+sourceG*.7152+sourceB*.0722)/255;
  const targetY=(target[0]*.2126+target[1]*.7152+target[2]*.0722)/255;
  // A soft luminance curve retains deep folds and fabric highlights without flattening midtones.
  const fabricLight=Math.max(.045,Math.min(.94,Math.pow(sourceY,.88)*.91+.035));
  const targetLight=Math.max(.06,Math.min(.92,targetHsl[2]));
  const light=Math.max(.045,Math.min(.94,fabricLight*(.72+targetLight*.28)));
  const sat=Math.max(.12,Math.min(.96,targetHsl[1]*.94));
  const colored=hslToRgb(targetHsl[0],sat,light);
  // Reintroduce a restrained amount of original pixel detail for natural textile variation.
  const detail=Math.max(-22,Math.min(22,(sourceY-targetY)*24));
  const tint=Math.min(1,alpha*.97);
  const red=Math.max(0,Math.min(255,colored[0]+detail));
  const green=Math.max(0,Math.min(255,colored[1]+detail));
  const blue=Math.max(0,Math.min(255,colored[2]+detail));
  d[i]=sourceR*(1-tint)+red*tint;
  d[i+1]=sourceG*(1-tint)+green*tint;
  d[i+2]=sourceB*(1-tint)+blue*tint;
 }
 work.putImageData(image,0,0);
 ctx.clearRect(0,0,w,hgt);ctx.drawImage(renderBuffer.canvas,0,0,w,hgt);
 // Inspection overlay is preview-only: never include it in full-resolution exports.
 if(showMaskOverlay&&!fullResolution){
  const active=activePart==='hijab'?hm:cm;
  const overlay=work.createImageData(rw,rh),od=overlay.data;
  for(let p=0;p<active.length;p+=4){
   const selected=active[p+3]/255,protectedArea=pm[p+3]/255;
   if(selected>0.04&&protectedArea<0.98){
    const alpha=Math.round(Math.min(0.34,selected*0.34)*255);
    od[p]=174;od[p+1]=115;od[p+2]=255;od[p+3]=alpha;
   }
   if(protectedArea>0.04){
    const alpha=Math.round(Math.min(0.38,protectedArea*0.38)*255);
    od[p]=75;od[p+1]=220;od[p+2]=157;od[p+3]=alpha;
   }
  }
  const overlayCanvas=document.createElement('canvas');overlayCanvas.width=rw;overlayCanvas.height=rh;
  overlayCanvas.getContext('2d').putImageData(overlay,0,0);
  ctx.drawImage(overlayCanvas,0,0,w,hgt);
 }
}
let drawPending=false;
function scheduleDraw(){if(drawPending)return;drawPending=true;requestAnimationFrame(()=>{drawPending=false;draw(false)})}
function pointer(e){const r=canvas.getBoundingClientRect();return{x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height}}
function activeMask(){return activeTool==='protect'?masks.protect:masks[activePart]}
function paintAt(p,first=false){
 const target=activeMask().ctx;target.save();target.globalCompositeOperation=activeTool==='erase'?'destination-out':'source-over';target.fillStyle='white';target.strokeStyle='white';target.lineWidth=brush;target.lineCap='round';target.lineJoin='round';
 if(first){target.beginPath();target.arc(p.x,p.y,brush/2,0,Math.PI*2);target.fill();target.beginPath();target.moveTo(p.x,p.y)}else{target.lineTo(p.x,p.y);target.stroke();target.beginPath();target.moveTo(p.x,p.y)}
 target.restore();scheduleDraw()
}
// Seleksi satu klik: region-growing dengan toleransi warna lebih ketat untuk mengurangi kebocoran ke area luar.
// Analisis diperkecil sementara untuk menghemat RAM; hasil mask dipetakan kembali ke resolusi foto.
function selectConnectedRegion(point){
 // Conservative local region-growing: tight color gate, edge barrier, area cap and one-pixel inner contour.
 const maxSide=900,scale=Math.min(1,maxSide/Math.max(canvas.width,canvas.height));
 const sw=Math.max(1,Math.round(canvas.width*scale)),sh=Math.max(1,Math.round(canvas.height*scale));
 const sample=document.createElement('canvas');sample.width=sw;sample.height=sh;
 const sctx=sample.getContext('2d',{willReadFrequently:true});sctx.drawImage(original,0,0,sw,sh);
 const data=sctx.getImageData(0,0,sw,sh).data;
 const sx=Math.max(0,Math.min(sw-1,Math.floor(point.x*scale))),sy=Math.max(0,Math.min(sh-1,Math.floor(point.y*scale)));
 const count=sw*sh,visited=new Uint8Array(count),queue=new Int32Array(count),region=new Uint8Array(count);
 // Convert sample pixels to CIE Lab so color distance follows human visual perception
 // more closely than raw RGB and behaves better under fabric shadows and highlights.
 const lab=new Float32Array(count*3);
 const linear=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
 const pivot=v=>v>.008856?Math.cbrt(v):(7.787*v+16/116);
 for(let i=0,p=0;i<count;i++,p+=4){
  const r=linear(data[p]),g=linear(data[p+1]),b=linear(data[p+2]);
  const x=pivot((r*.4124564+g*.3575761+b*.1804375)/.95047);
  const y=pivot(r*.2126729+g*.7151522+b*.072175);
  const z=pivot((r*.0193339+g*.119192+b*.9503041)/1.08883);
  const q=i*3;lab[q]=116*y-16;lab[q+1]=500*(x-y);lab[q+2]=200*(y-z);
 }
 const start=sy*sw+sx;
 // Use a small seed neighborhood rather than a single pixel. This is more stable
 // on fabric weave, printed patterns, highlights and soft shadows.
 let sl=0,sa=0,sb=0,seedSamples=0,seedVariance=0;
 for(let oy=-2;oy<=2;oy++)for(let ox=-2;ox<=2;ox++){
  const xx=sx+ox,yy=sy+oy;if(xx<0||yy<0||xx>=sw||yy>=sh)continue;
  const q=(yy*sw+xx)*3;sl+=lab[q];sa+=lab[q+1];sb+=lab[q+2];seedSamples++;
 }
 sl/=seedSamples;sa/=seedSamples;sb/=seedSamples;
 for(let oy=-2;oy<=2;oy++)for(let ox=-2;ox<=2;ox++){
  const xx=sx+ox,yy=sy+oy;if(xx<0||yy<0||xx>=sw||yy>=sh)continue;
  const q=(yy*sw+xx)*3,dl=lab[q]-sl,da=lab[q+1]-sa,db=lab[q+2]-sb;
  seedVariance+=dl*dl+da*da+db*db;
 }
 const localVariation=Math.sqrt(seedVariance/Math.max(1,seedSamples));
 const seedTolerance=Math.max(27,Math.min(43,27+localVariation*.65));
 const seedLimit=seedTolerance*seedTolerance,edgeLimit=22*22;
 let head=0,tail=0;queue[tail++]=start;visited[start]=1;
 const areaLimit=Math.floor(count*.28);
 const neighbors8=[-1,1,-sw,sw,-sw-1,-sw+1,sw-1,sw+1];
 while(head<tail&&tail<areaLimit){
  const idx=queue[head++],p=idx*3;region[idx]=1;const col=idx%sw;
  for(let k=0;k<8;k++){
   if((k===0||k===4||k===6)&&col===0)continue;
   if((k===1||k===5||k===7)&&col===sw-1)continue;
   if((k===2||k===4||k===5)&&idx<sw)continue;
   if((k===3||k===6||k===7)&&idx>=count-sw)continue;
   const n=idx+neighbors8[k];if(n<0||n>=count||visited[n])continue;
   visited[n]=1;const q=n*3;
   const dl=lab[q]-sl,da=lab[q+1]-sa,db=lab[q+2]-sb;
   const nl=lab[q]-lab[p],na=lab[q+1]-lab[p+1],nb=lab[q+2]-lab[p+2];
   const seedDist=dl*dl+da*da+db*db,edgeDist=nl*nl+na*na+nb*nb;
   if(seedDist<=seedLimit&&edgeDist<=edgeLimit)queue[tail++]=n;
  }
 }
 if(tail>=areaLimit){message('Seleksi dihentikan karena area terlalu luas. Klik bagian kain yang lebih khas agar area luar tidak ikut terpilih.');return}
 if(tail<Math.max(8,count*.00002)){message('Area kain belum terdeteksi. Klik bagian kain yang lebih jelas.');return}
 // Keep connected fabric pixels while softening only the most exposed boundary.
 const clean=new Uint8Array(count);
 for(let y=1;y<sh-1;y++)for(let x=1;x<sw-1;x++){
  const i=y*sw+x;if(!region[i])continue;
  let adjacent=0;
  for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++)if(ox||oy)adjacent+=region[i+oy*sw+ox]?1:0;
  clean[i]=adjacent>=5?2:1;
 }
 const regionCanvas=document.createElement('canvas');regionCanvas.width=sw;regionCanvas.height=sh;
 const rctx=regionCanvas.getContext('2d'),maskImage=rctx.createImageData(sw,sh);let kept=0;
 for(let i=0;i<count;i++)if(clean[i]){const q=i*4;maskImage.data[q]=255;maskImage.data[q+1]=255;maskImage.data[q+2]=255;maskImage.data[q+3]=clean[i]===2?255:175;kept++}
 if(kept<Math.max(5,count*.00001)){message('Area kain terlalu tipis untuk dipilih otomatis. Klik bagian kain yang lebih lebar.');return}
 rctx.putImageData(maskImage,0,0);
 const target=activeMask().ctx;target.save();target.globalCompositeOperation=activeTool==='erase'?'destination-out':'source-over';target.drawImage(regionCanvas,0,0,canvas.width,canvas.height);target.restore();
 scheduleDraw();
 message('Seleksi satu klik berbasis perbedaan warna Lab selesai. Batas kain dipertahankan lebih ketat untuk menekan kebocoran; periksa tepi sebelum menerapkan warna.');
}
let pointerStart=null,pointerStartClient=null,pointerMoved=false;
canvas.addEventListener('pointerdown',e=>{if(!photo||showOriginal||activeTool==='auto')return;e.preventDefault();painting=true;pointerMoved=false;canvas.setPointerCapture(e.pointerId);pointerStart=pointer(e);pointerStartClient={x:e.clientX,y:e.clientY};const t=activeMask().ctx;t.beginPath();t.moveTo(pointerStart.x,pointerStart.y)});
canvas.addEventListener('pointermove',e=>{if(!painting)return;const p=pointer(e);if(Math.hypot(e.clientX-pointerStartClient.x,e.clientY-pointerStartClient.y)>5)pointerMoved=true;if(pointerMoved)paintAt(p)});
function stopPaint(e){if(!painting)return;const wasMoved=pointerMoved;painting=false;for(const x of Object.values(masks))x.ctx.beginPath();if(!wasMoved&&pointerStart&&activeTool!=='protect')selectConnectedRegion(pointerStart);else if(!wasMoved&&pointerStart&&activeTool==='protect')paintAt(pointerStart,true);pointerStart=null;pointerStartClient=null}
canvas.addEventListener('pointerup',stopPaint);canvas.addEventListener('pointercancel',()=>{painting=false;pointerStart=null;pointerStartClient=null});canvas.addEventListener('lostpointercapture',()=>{painting=false;pointerStart=null;pointerStartClient=null});
function setPart(part){activePart=part;$$('.part').forEach(b=>b.classList.toggle('active',b.dataset.part===part));$('#hijabPanel').hidden=part!=='hijab';$('#clothesPanel').hidden=part!=='clothes';$('#selectionStatus').textContent=aiReady?'Masker AI siap · pilih warna '+(part==='hijab'?'kerudung':'pakaian'):'AI belum selesai memproses foto…';}
$$('.part').forEach(b=>b.onclick=()=>setPart(b.dataset.part));
$('#hijabColor').oninput=e=>{selectedColors.hijab=e.target.value;swatches('#hijabSwatches','hijab');draw()};
$('#clothesColor').oninput=e=>{selectedColors.clothes=e.target.value;swatches('#clothesSwatches','clothes');draw()};
$$('.outfit').forEach(b=>b.onclick=()=>{
 const key=b.dataset.outfit;
 const map={jas:'jas',jasHitam:'jasHitam',blazer:'blazer',tuxedo:'tuxedo',kemeja:'jas',polo:'blazer',batik:'jas'};
 activeOutfit=map[key]||'jas';
 $$('.outfit').forEach(x=>x.classList.toggle('active',x===b));
 if(!photo){message('Unggah foto terlebih dahulu, lalu seleksi area pakaian.');return}
 const mask=masks.clothes.ctx.getImageData(0,0,canvas.width,canvas.height).data;
 let selected=false;for(let i=3;i<mask.length;i+=4){if(mask[i]>20){selected=true;break}}
 if(!selected){message('Model '+outfitStyles[activeOutfit].name+' dipilih. Seleksi area pakaian terlebih dahulu agar jas diterapkan pada foto.');return}
 draw();message('Model '+outfitStyles[activeOutfit].name+' diterapkan pada area pakaian yang diseleksi. Rapikan batas masker dan lindungi wajah/tangan bila perlu.');
});
$('#uploadBtn').onclick=$('#changePhotoBtn').onclick=()=>$('#photoInput').click();$('#photoInput').onchange=e=>{setPhoto(e.target.files[0]);e.target.value=''};
$('#brushBtn').onclick=()=>{activeTool='brush';$('#brushBtn').classList.add('active');$('#eraseBtn').classList.remove('active');$('#protectBtn').classList.remove('active');$('#selectionStatus').textContent='Kuas: tambah seleksi '+(activePart==='hijab'?'kerudung':'pakaian')};
$('#eraseBtn').onclick=()=>{activeTool='erase';$('#eraseBtn').classList.add('active');$('#brushBtn').classList.remove('active');$('#protectBtn').classList.remove('active');$('#selectionStatus').textContent='Penghapus: hapus seleksi bagian aktif'};
$('#protectBtn').onclick=()=>{activeTool='protect';$('#protectBtn').classList.add('active');$('#brushBtn').classList.remove('active');$('#eraseBtn').classList.remove('active');$('#selectionStatus').textContent='Lindungi: area ini tidak akan diwarnai'};
$('#brushSize').oninput=e=>{brush=+e.target.value;$('#brushSizeLabel').textContent=brush+' px'};
$('#maskOverlayToggle').onchange=e=>{showMaskOverlay=e.target.checked;draw();};
$('#clearMaskBtn').onclick=()=>{const target=activeTool==='protect'?masks.protect:masks[activePart];target.ctx.clearRect(0,0,canvas.width,canvas.height);draw();message(activeTool==='protect'?'Area lindungi dibersihkan.':'Seleksi '+(activePart==='hijab'?'kerudung':'pakaian')+' dibersihkan.')};
$('#applyBtn').onclick=()=>{if(!photo)return;draw();message(aiReady?'Edit diterapkan pada masker AI. Pilih Kerudung atau Baju/Kostum untuk mengganti warna tanpa seleksi manual.':'AI belum aktif; gunakan seleksi otomatis setelah model berhasil dimuat.')};
$('#compareBtn').onclick=()=>{showOriginal=!showOriginal;$('#compareBtn').textContent=showOriginal?'Kembali ke edit':'Lihat asli';draw()};
$('#downloadBtn').onclick=()=>{if(!photo)return;draw(true);canvas.toBlob(blob=>{if(!blob){message('Ekspor PNG gagal. Browser mungkin kehabisan memori.');return}const url=URL.createObjectURL(blob),a=document.createElement('a');a.download='vanndik-dressup-edit.png';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);message('PNG berhasil dibuat pada '+photo.width+' × '+photo.height+' px. Foto sumber tidak ditimpa.')},'image/png')};
$('#zoomIn').onclick=()=>{zoom=Math.min(2,zoom+.1);$('#zoomLabel').textContent=Math.round(zoom*100)+'%';canvas.style.transform='scale('+zoom+')'};
$('#zoomOut').onclick=()=>{zoom=Math.max(.5,zoom-.1);$('#zoomLabel').textContent=Math.round(zoom*100)+'%';canvas.style.transform='scale('+zoom+')'};
$('#fitBtn').onclick=()=>{zoom=1;canvas.style.transform='';$('#zoomLabel').textContent='100%'};
$('#resetBtn').onclick=()=>{if(!photo)return;resetMasks(canvas.width,canvas.height);selectedColors.hijab='#765b91';selectedColors.clothes='#26354d';$('#hijabColor').value=selectedColors.hijab;$('#clothesColor').value=selectedColors.clothes;swatches('#hijabSwatches','hijab');swatches('#clothesSwatches','clothes');draw();message('Semua edit direset. Foto sumber tetap utuh.')};
$('#garmentInput').onchange=e=>{let count=0;for(const file of e.target.files){if(!file.type.startsWith('image/'))continue;const url=URL.createObjectURL(file),im=document.createElement('img');im.src=url;im.className='garment-thumb';im.title=file.name;$('#garmentList').append(im);count++}message(count+' referensi ditampilkan dalam katalog sesi. Belum digunakan untuk mengganti pakaian secara otomatis.')};
const dz=$('#dropzone');['dragenter','dragover'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.style.borderColor='#b89bfa'}));['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.style.borderColor=''}));dz.addEventListener('drop',e=>setPhoto(e.dataTransfer.files[0]));
