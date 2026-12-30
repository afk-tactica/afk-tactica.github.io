/* タイトルの帯 art/title.webp のもと。夜の森と浮かぶ城を描き、下の端に丘の帯を重ねる。帯より下は透明で、紙の地が見える。このアプリのために描いた絵で、ページでは読み込まない */
const W=1200,H=700,c=document.createElement('canvas');c.width=W;c.height=H;document.body.append(c);const g=c.getContext('2d',{willReadFrequently:true});
let sd=+(new URLSearchParams(location.search).get('s')||7);const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},rr=(a,b)=>a+(b-a)*R();
const grad=(x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach(([o,k])=>q.addColorStop(o,k));return q};
const P=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();g.fill()};
const glow=(x,y,r,k,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,k);q.addColorStop(1,k.replace(/[\d.]+\)$/,'0)'));g.globalAlpha=a??1;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1};
const cloud=(x,y,w,top,bot,n=26)=>{const b=[];for(let i=0;i<n;i++){const t=R(),px=x+(t-.5)*w,h=w*.17*(1-Math.pow(Math.abs(t-.5)*2,1.6))+w*.03;b.push([px,y-rr(0,h),rr(.4,1)*h*.62+w*.02])}
 for(const [dx,dy,k] of [[0,w*.02,bot],[-w*.006,-w*.012,top]]){g.fillStyle=k;for(const [a,b2,r] of b){g.beginPath();g.arc(a+dx,b2+dy,r*(k===top?.86:1),0,7);g.fill()}}};
const tower=(x,y,w,h,roof,wall='#efe2cf',sh='#b79a92')=>{g.fillStyle=wall;g.fillRect(x-w/2,y-h,w,h);g.fillStyle=sh;g.fillRect(x+w*.1,y-h,w*.4,h);P([[x-w*.72,y-h+2],[x,y-h-w*1.9],[x+w*.72,y-h+2]],roof);P([[x+w*.05,y-h+2],[x,y-h-w*1.9],[x+w*.72,y-h+2]],'rgba(20,30,80,.28)');g.fillStyle='#ffd977';g.fillRect(x-w*.24,y-h+w*.35,w*.2,w*.34);g.strokeStyle='#ffe9b0';g.lineWidth=1.500;g.beginPath();g.moveTo(x,y-h-w*1.9);g.lineTo(x,y-h-w*2.4);g.stroke();P([[x,y-h-w*2.4],[x+w*.5,y-h-w*2.22],[x,y-h-w*2.05]],'#e8574f')};
const isle=(x,y,w,d,top='#6fae5e')=>{const pts=[[x-w/2,y]],n=9;for(let i=1;i<n;i++){const t=i/n;pts.push([x-w/2+w*t+rr(-6,6),y+d*(1-Math.pow(Math.abs(t-.5)*2,1.3))*rr(.7,1.1)])}pts.push([x+w/2,y]);P(pts,grad(x-w/2,y,x+w/2,y+d,[[0,'#a98570'],[.5,'#7d6273'],[1,'#4c4a72']]));for(let i=0;i<7;i++){const a=rr(-.4,.4)*w;P([[x+a-8,y+6],[x+a+rr(-8,8),y+d*rr(.35,.7)],[x+a+10,y+6]],'rgba(60,50,90,.35)')}g.fillStyle=top;g.beginPath();g.ellipse(x,y,w/2,w*.075,0,0,7);g.fill();g.fillStyle='rgba(210,232,130,.65)';g.beginPath();g.ellipse(x-w*.08,y-w*.02,w*.36,w*.04,0,0,7);g.fill()};
const bush=(x,y,r,k,l)=>{for(let i=0;i<7;i++){g.fillStyle=i<4?k:l;g.beginPath();g.arc(x+rr(-r,r),y-rr(0,r),r*rr(.35,.6),0,7);g.fill()}};

g.fillStyle=grad(0,0,0,H,[[0,'#14284f'],[.45,'#1f4f78'],[.75,'#2f7f8c'],[1,'#3f9a8c']]);g.fillRect(0,0,W,H);
glow(690,330,460,'rgba(255,226,160,.6)');glow(690,330,190,'rgba(255,244,206,.9)');g.fillStyle='#fff0c4';g.beginPath();g.arc(690,318,96,0,7);g.fill();
for(let i=0;i<120;i++){g.fillStyle=`rgba(255,255,255,${rr(.3,.9)})`;g.beginPath();g.arc(rr(0,W),rr(0,360),rr(.8,2.6),0,7);g.fill()}
cloud(130,560,430,'#5f9fb4','#34718c');cloud(1070,430,400,'#6aa7b4','#3b7a90',24);cloud(330,250,240,'#3f7596','#2a567c',14);cloud(1010,170,260,'#3a6d92','#264f78',14);
const pine=(x,y,s,k,l)=>{for(let i=0;i<4;i++){const w=s*(.62-i*.12),yy=y-s*.34*i;P([[x-w,yy],[x,yy-s*.7],[x+w,yy]],k);P([[x-w,yy],[x,yy-s*.7],[x-w*.1,yy]],l)}};

P([[380,700],[520,520],[600,590],[720,480],[860,600],[960,530],[1120,700]],'#2d6d80');P([[720,480],[860,600],[960,700],[770,700],[745,560]],'#24596f');P([[520,520],[600,590],[640,700],[560,700],[545,580]],'#24596f');
g.save();g.translate(135,185);g.scale(.8,.8);isle(590,352,360,150);
bush(720,300,46,'#c2612f','#f3a63e');bush(745,330,34,'#c2612f','#f7bf55');g.fillStyle='#6b4a55';g.fillRect(722,318,13,36);bush(722,285,34,'#d9782f','#ffc95e');
tower(655,346,34,96,'#2f8f86');tower(520,348,40,150,'#c4553f');tower(480,350,26,60,'#2f8f86');g.fillStyle='#e6d5c0';g.fillRect(505,292,160,56);P([[500,294],[545,262],[625,262],[672,294]],'#b84a3a');P([[600,262],[625,262],[672,294],[612,294]],'rgba(60,20,50,.3)');g.fillStyle='#c7ab9d';g.fillRect(505,336,160,12);tower(590,300,24,66,'#c4553f');for(const x of [540,565,615,640]){g.fillStyle='#ffd977';g.fillRect(x,308,9,15)}g.fillStyle='#6b4a55';g.beginPath();g.arc(588,348,13,Math.PI,0);g.fill();g.fillRect(575,342,26,8);bush(452,354,18,'#3f8260','#9ad06a');bush(690,356,14,'#3f8260','#9ad06a');
g.fillStyle=grad(0,356,0,540,[[0,'rgba(240,252,255,.95)'],[1,'rgba(240,252,255,0)']]);g.fillRect(676,358,13,180);g.fillRect(482,358,8,130);
g.restore();
isle(330,440,84,46);tower(332,437,15,30,'#c2574e');bush(308,438,8,'#3f8260','#8fca66');
for(let i=0;i<44;i++){const x=rr(-20,W+20);pine(x,rr(600,660),rr(44,86),'#174f5a','#2c7a72')}
for(let i=0;i<20;i++){const x=R()<.45?rr(-20,300):rr(880,W+20);pine(x,rr(640,690),rr(100,150),'#0f3a48','#1f6263')}
const src=g.getImageData(0,0,W,H),D=src.data,px=(x,y)=>{x=Math.max(0,Math.min(W-1,x|0));y=Math.max(0,Math.min(H-1,y|0));const i=(y*W+x)*4;return[D[i],D[i+1],D[i+2]]};
const lum=(x,y)=>{const p=px(x,y);return p[0]*.3+p[1]*.6+p[2]*.1};g.lineCap='round';
for(const [n,len,w,al,th] of [[8000,30,13,.5,14],[24000,13,5,.6,30],[30000,7,2.400,.6,999]])for(let i=0;i<n;i++){const x=R()*W,y=R()*H,dx=lum(x+4,y)-lum(x-4,y),dy=lum(x,y+4)-lum(x,y-4),m=Math.hypot(dx,dy);if(m>th)continue;const a=m>6?Math.atan2(dy,dx)+Math.PI/2:Math.sin(x*.006+y*.004)*.7+rr(-.3,.3),q=px(x,y),j=rr(-11,11);g.globalAlpha=al;g.strokeStyle=`rgb(${q[0]+j|0},${q[1]+j|0},${q[2]+j*.7|0})`;g.lineWidth=w*rr(.6,1.2);const L=len*rr(.5,1.1);g.beginPath();g.moveTo(x-Math.cos(a)*L/2,y-Math.sin(a)*L/2);g.lineTo(x+Math.cos(a)*L/2,y+Math.sin(a)*L/2);g.stroke()}
g.globalAlpha=1;
g.fillStyle=grad(0,0,W,0,[[0,'rgba(8,20,44,.62)'],[.42,'rgba(8,20,44,.2)'],[.6,'rgba(8,20,44,.06)'],[1,'rgba(8,20,44,.36)']]);g.fillRect(0,0,W,H);
g.globalCompositeOperation='screen';for(let i=0;i<34;i++){const x=rr(0,W),y=rr(330,620),r=rr(3,8);glow(x,y,r*3,'rgba(255,232,140,.6)');g.fillStyle='rgba(255,250,215,.95)';g.beginPath();g.arc(x,y,r*.3,0,7);g.fill()}g.globalCompositeOperation='source-over';
/* 丘の帯。左は細く、右へ向かって盛り上がる */
const hill=(pts,f)=>{g.fillStyle=f;g.beginPath();g.moveTo(-4,H+4);g.lineTo(-4,pts[0]);g.bezierCurveTo(...pts[1]);g.bezierCurveTo(...pts[2]);g.lineTo(W+4,H+4);g.closePath();g.fill()};
hill([596,[240,560,420,640,720,622],[900,610,1010,520,1204,470]],grad(0,0,W,0,[[0,'#1c5f5c'],[1,'#17695a']]));
/* 右の丘に立つ小さな塔 */
const spire=(x,y,w,h)=>{g.fillStyle='#0f4148';g.fillRect(x-w/2,y-h,w,h);P([[x-w*.8,y-h+1],[x,y-h-w*2.1],[x+w*.8,y-h+1]],'#0f4148');g.fillStyle='#ffe08a';g.beginPath();g.arc(x,y-h*.62,w*.17,Math.PI,0);g.rect(x-w*.17,y-h*.62,w*.34,h*.2);g.fill()};
spire(985,570,34,66);spire(1030,552,46,96);spire(1078,540,30,60);
hill([612,[250,590,430,656,740,642],[930,630,1030,560,1204,530]],grad(0,0,W,0,[[0,'#2f8a5d'],[.55,'#3b9f63'],[1,'#7cc455']]));
g.strokeStyle='rgba(255,255,255,.2)';g.lineWidth=2.5;for(let i=0;i<5;i++){g.beginPath();g.moveTo(860+i*22,648-i*2);g.bezierCurveTo(980+i*18,640-i*4,1080+i*14,600-i*8,1204,556+i*13);g.stroke()}
g.strokeStyle=grad(0,0,250,0,[[0,'rgba(255,255,255,.24)'],[1,'rgba(255,255,255,0)']]);for(let i=0;i<5;i++){g.beginPath();g.moveTo(-4,622+i*9);g.bezierCurveTo(80,612+i*9,150,612+i*8,250,622+i*6);g.stroke()}
hill([650,[270,616,460,672,760,660],[960,650,1060,618,1204,592]],'#f0b545');
/* 帯より下は抜く */
g.globalCompositeOperation='destination-out';hill([662,[270,624,460,680,760,668],[960,658,1060,630,1204,604]],'#000');g.globalCompositeOperation='source-over';document.title='done';
