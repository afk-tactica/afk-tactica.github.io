/* 背景 art/world.webp のもと。形を描いてから、筆の跡を重ねて絵本のような質感にする。このアプリのために描いた絵で、ページでは読み込まない */
const W=900,H=2000,O=400,c=document.createElement('canvas');c.width=W;c.height=H;document.body.append(c);const g=c.getContext('2d',{willReadFrequently:true});
let sd=+(new URLSearchParams(location.search).get('s')||7);const R=()=>{sd=(sd*16807)%2147483647;return sd/2147483647},rr=(a,b)=>a+(b-a)*R();
const grad=(x0,y0,x1,y1,st)=>{const q=g.createLinearGradient(x0,y0,x1,y1);st.forEach(([o,k])=>q.addColorStop(o,k));return q};
const P=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach(([x,y],i)=>g[i?'lineTo':'moveTo'](x,y));g.closePath();g.fill()};
/* 空 */
g.fillStyle=grad(0,0,0,H,[[0,'#24407f'],[.1,'#2f63a3'],[.22,'#3f92b8'],[.38,'#63b7b9'],[.52,'#8fc7ae'],[.62,'#e3cc95'],[.7,'#f3b981'],[1,'#c97f5d']]);g.fillRect(0,0,W,H);
const glow=(x,y,r,k,a)=>{const q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,k);q.addColorStop(1,k.replace(/[\d.]+\)$/,'0)'));g.globalAlpha=a??1;g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1};
glow(560,170,430,'rgba(255,226,160,.8)');glow(560,170,170,'rgba(255,246,214,.95)');g.fillStyle='#fff3cf';g.beginPath();g.arc(560,165,96,0,7);g.fill();
for(let i=0;i<70;i++){g.fillStyle=`rgba(255,255,255,${rr(.3,.9)})`;g.beginPath();g.arc(rr(0,430),rr(0,210),rr(.8,2.4),0,7);g.fill()}
/* 雲 */
const cloud=(x,y,w,top,bot,n=26)=>{const b=[];for(let i=0;i<n;i++){const t=R(),px=x+(t-.5)*w,h=w*.17*(1-Math.pow(Math.abs(t-.5)*2,1.6))+w*.03;b.push([px,y-rr(0,h),rr(.4,1)*h*.62+w*.02])}
 for(const [dx,dy,k] of [[0,w*.02,bot],[-w*.006,-w*.012,top]]){g.fillStyle=k;for(const [a,b2,r] of b){g.beginPath();g.arc(a+dx,b2+dy,r*(k===top?.86:1),0,7);g.fill()}}};
cloud(110,395,420,'#d9f0ee','#79b6cc');cloud(850,300,330,'#fbe9cf','#8fbcd0',22);cloud(-10,120,230,'#7fb4d6','#4a86b6',14);
/* 浮島と城 */
const tower=(x,y,w,h,roof,wall='#efe2cf',sh='#b79a92')=>{g.fillStyle=wall;g.fillRect(x-w/2,y-h,w,h);g.fillStyle=sh;g.fillRect(x+w*.1,y-h,w*.4,h);P([[x-w*.72,y-h+2],[x,y-h-w*1.9],[x+w*.72,y-h+2]],roof);P([[x+w*.05,y-h+2],[x,y-h-w*1.9],[x+w*.72,y-h+2]],'rgba(20,30,80,.28)');g.fillStyle='#ffd977';g.fillRect(x-w*.24,y-h+w*.35,w*.2,w*.34);g.strokeStyle='#ffe9b0';g.lineWidth=1.500;g.beginPath();g.moveTo(x,y-h-w*1.9);g.lineTo(x,y-h-w*2.4);g.stroke();P([[x,y-h-w*2.4],[x+w*.5,y-h-w*2.22],[x,y-h-w*2.05]],'#e8574f')};
const isle=(x,y,w,d,top='#6fae5e')=>{const pts=[[x-w/2,y]],n=9;for(let i=1;i<n;i++){const t=i/n;pts.push([x-w/2+w*t+rr(-6,6),y+d*(1-Math.pow(Math.abs(t-.5)*2,1.3))*rr(.7,1.1)])}pts.push([x+w/2,y]);P(pts,grad(x-w/2,y,x+w/2,y+d,[[0,'#a98570'],[.5,'#7d6273'],[1,'#4c4a72']]));for(let i=0;i<7;i++){const a=rr(-.4,.4)*w;P([[x+a-8,y+6],[x+a+rr(-8,8),y+d*rr(.35,.7)],[x+a+10,y+6]],'rgba(60,50,90,.35)')}g.fillStyle=top;g.beginPath();g.ellipse(x,y,w/2,w*.075,0,0,7);g.fill();g.fillStyle='rgba(210,232,130,.65)';g.beginPath();g.ellipse(x-w*.08,y-w*.02,w*.36,w*.04,0,0,7);g.fill()};
const bush=(x,y,r,k,l)=>{for(let i=0;i<7;i++){g.fillStyle=i<4?k:l;g.beginPath();g.arc(x+rr(-r,r),y-rr(0,r),r*rr(.35,.6),0,7);g.fill()}};
g.save();g.translate(-10,18);g.scale(.88,.88);isle(590,352,360,150);
bush(720,300,46,'#c2612f','#f3a63e');bush(745,330,34,'#c2612f','#f7bf55');g.fillStyle='#6b4a55';g.fillRect(722,318,13,36);bush(722,285,34,'#d9782f','#ffc95e');
tower(655,346,34,96,'#2f8f86');tower(520,348,40,150,'#c4553f');tower(480,350,26,60,'#2f8f86');g.fillStyle='#e6d5c0';g.fillRect(505,292,160,56);P([[500,294],[545,262],[625,262],[672,294]],'#b84a3a');P([[600,262],[625,262],[672,294],[612,294]],'rgba(60,20,50,.3)');g.fillStyle='#c7ab9d';g.fillRect(505,336,160,12);tower(590,300,24,66,'#c4553f');for(const x of [540,565,615,640]){g.fillStyle='#ffd977';g.fillRect(x,308,9,15)}g.fillStyle='#6b4a55';g.beginPath();g.arc(588,348,13,Math.PI,0);g.fill();g.fillRect(575,342,26,8);bush(452,354,18,'#3f8260','#9ad06a');bush(690,356,14,'#3f8260','#9ad06a');
g.fillStyle=grad(0,356,0,540,[[0,'rgba(240,252,255,.95)'],[1,'rgba(240,252,255,0)']]);g.fillRect(676,358,13,180);g.fillRect(482,358,8,130);g.restore();
isle(300,235,96,52);tower(302,232,17,34,'#c2574e');bush(275,235,9,'#3f8260','#8fca66');isle(770,470,120,60);bush(758,470,17,'#3f8260','#8fca66');bush(796,471,13,'#3f8260','#7fbf62');
/* 鳥 */
g.strokeStyle='#fff';g.lineWidth=3;for(const [x,y,s] of [[390,150,11],[422,131,8],[364,125,7],[760,190,8]]){g.beginPath();g.moveTo(x-s,y-s*.4);g.quadraticCurveTo(x-s*.4,y-s*.9,x,y);g.quadraticCurveTo(x+s*.4,y-s*.9,x+s,y-s*.4);g.stroke()}
cloud(260,640,560,'#d6efec','#86c0c6',34);cloud(800,790,480,'#e6f2e2','#93c6bf',30);cloud(90,960,520,'#e3f0d9','#9ccab5',30);cloud(720,1130,620,'#f8e8c6','#bcc9a4',34);cloud(150,1260,460,'#fbe6c0','#c9c79c',26);
g.save();g.translate(0,O);
/* 山 */
const ridge=(y,a,k0,k1,f=1,o=0)=>{const p=[[0,H]];for(let x=0;x<=W+16;x+=8)p.push([x,y-a*(Math.sin(x*.006*f+o)+.55*Math.sin(x*.015*f+o*2.3)+.25*Math.sin(x*.037*f+o))]);p.push([W,H]);P(p,grad(0,y-a*1.6,0,y+260,[[0,k0],[1,k1]]));return x=>y-a*(Math.sin(x*.006*f+o)+.55*Math.sin(x*.015*f+o*2.3)+.25*Math.sin(x*.037*f+o))};
P([[0,1130],[90,1010],[150,1060],[260,930],[340,1030],[420,985],[520,1100],[0,1160]],'#8fb0b8');P([[260,930],[340,1030],[380,1130],[290,1130],[275,1020]],'#7397ab');P([[470,1120],[620,960],[700,1040],[800,945],[900,1050],[900,1150]],'#9db8b2');P([[800,945],[900,1050],[900,1150],[840,1150],[822,1040]],'#7d9fa9');P([[620,960],[700,1040],[720,1140],[640,1140],[632,1040]],'#86a7ad');P([[90,1010],[150,1060],[170,1130],[110,1130]],'#7c9fae');
P([[0,1120],[900,1090],[900,1260],[0,1260]],'#8fbf9f');ridge(1125,34,'#9fc7a0','#6da884',1,1);const h2=ridge(1200,44,'#7fb77b','#4c8f70',1.2,2.6);
const pine=(x,y,s,k,l)=>{for(let i=0;i<4;i++){const w=s*(.62-i*.12),yy=y-s*.34*i;P([[x-w,yy],[x,yy-s*.7],[x+w,yy]],k);P([[x-w,yy],[x,yy-s*.7],[x-w*.1,yy]],l)}};
for(let i=0;i<46;i++){const x=rr(0,W);pine(x,h2(x)+rr(4,30),rr(18,34),'#2f7468','#57a07a')}
const h3=ridge(1310,40,'#6cae66','#2f7a60',1.5,4.2);
/* 村の明かり */
for(const [x,s] of [[250,1],[300,.8],[205,.75],[640,.9],[690,.7]]){const y=h3(x)+16;g.fillStyle='#f3e3c8';g.fillRect(x-14*s,y-22*s,28*s,24*s);P([[x-20*s,y-20*s],[x,y-44*s],[x+20*s,y-20*s]],s>.85?'#cf5d4d':'#4668b4');glow(x,y-10*s,34*s,'rgba(255,205,90,.8)');g.fillStyle='#ffdf82';g.fillRect(x-4*s,y-14*s,8*s,9*s)}
for(let i=0;i<40;i++){const x=rr(0,W);if((x>170&&x<340)||(x>600&&x<720))continue;pine(x,h3(x)+rr(10,50),rr(34,62),'#1f5f5c','#3f8f70')}
const h4=ridge(1450,34,'#4a9a5e','#17544f',1.7,.4);P([[395,H],[470,1530],[430,1480],[520,1430],[500,1475],[560,1530],[560,H]],'rgba(240,214,150,.75)');
for(let i=0;i<30;i++){const x=R()<.5?rr(-20,310):rr(630,W+20);pine(x,h4(x)+rr(20,130),rr(80,140),'#124648','#2b7564')}
for(let i=0;i<260;i++){const x=rr(0,W),y=h4(x)+rr(6,150);g.strokeStyle=`rgba(${rr(120,200)|0},${rr(190,230)|0},110,.55)`;g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+4,y-9,x+rr(4,12),y-rr(10,20));g.stroke()}
for(let i=0;i<90;i++){const x=rr(0,W),y=h4(x)+rr(10,140);g.fillStyle=['#ffd66b','#ff9d8a','#fff','#c9a6ff'][i%4];g.beginPath();g.arc(x,y,rr(2,4),0,7);g.fill()}
g.restore();
/* 筆の跡 */
const src=g.getImageData(0,0,W,H),D=src.data,px=(x,y)=>{x=Math.max(0,Math.min(W-1,x|0));y=Math.max(0,Math.min(H-1,y|0));const i=(y*W+x)*4;return[D[i],D[i+1],D[i+2]]};
const lum=(x,y)=>{const p=px(x,y);return p[0]*.3+p[1]*.6+p[2]*.1};g.lineCap='round';
for(const [n,len,w,al,th] of [[16000,30,13,.5,14],[52000,13,5,.6,30],[60000,7,2.400,.6,999]])for(let i=0;i<n;i++){const x=R()*W,y=R()*H,dx=lum(x+4,y)-lum(x-4,y),dy=lum(x,y+4)-lum(x,y-4),m=Math.hypot(dx,dy);if(m>th)continue;const a=m>6?Math.atan2(dy,dx)+Math.PI/2:Math.sin(x*.006+y*.004)*.7+rr(-.3,.3),q=px(x,y),j=rr(-11,11);g.globalAlpha=al;g.strokeStyle=`rgb(${q[0]+j|0},${q[1]+j|0},${q[2]+j*.7|0})`;g.lineWidth=w*rr(.6,1.2);const L=len*rr(.5,1.1);g.beginPath();g.moveTo(x-Math.cos(a)*L/2,y-Math.sin(a)*L/2);g.lineTo(x+Math.cos(a)*L/2,y+Math.sin(a)*L/2);g.stroke()}
g.globalAlpha=1;
/* 光の粒 */
g.globalCompositeOperation='screen';for(let i=0;i<70;i++){const x=rr(0,W),y=rr(420,H),r=rr(3,9);glow(x,y,r*3,'rgba(255,226,140,.55)');g.fillStyle='rgba(255,248,215,.9)';g.beginPath();g.arc(x,y,r*.28,0,7);g.fill()}
g.globalCompositeOperation='source-over';document.title='done';
