/* KORTSPOR: den færdige grafik. Alt herfra er ren HTML, CSS og SVG uden scripts. */
/* Kortstile. vej: klasser, bredde på oversigt (0 = vises ikke), bredde på nært kort, farve */
const VEJE=(a,b,c,d,e)=>[[[6,7],0,4,a],[[5],0,5,b],[[4],3.5,7,c],[[3],4.5,9,d],[[2,1,0,12,13],6.5,12,e]];
const STILE={lys:{n:'Lys redaktionel',vand:'#cddbe1',land:'#fbf9f4',skov:'#dde7d3',by:'#eee5d8',kant:'#d9d2c6',tekst:'#231f20',halo:'#ffffff',vandtekst:'#3c6475',bane:'#77716a',graense:'#8d8479',vej:VEJE('#d3d0ca','#cbc7c0','#c0bbb2','#b5afa5','#a59e93')},
almindelig:{n:'Almindelig',vand:'#a9d0de',land:'#f6f3ea',skov:'#bfdcae',by:'#e3dbcf',kant:'#c9bfae',tekst:'#231f20',halo:'#ffffff',vandtekst:'#24566b',bane:'#5f5b57',graense:'#8a6d8f',vej:VEJE('#c9c3b8','#bdb6aa','#dcb95f','#d99c4a','#c9703f')},
graa:{n:'Grå',vand:'#d2d6d9',land:'#f8f8f7',skov:'#e9ebe8',by:'#ececea',kant:'#d0d0ce',tekst:'#2a2a2a',halo:'#ffffff',vandtekst:'#4f5a60',bane:'#777777',graense:'#8a8a8a',vej:VEJE('#d6d6d4','#cbcbc9','#bfbfbd','#b0b0ae','#9a9a98')},
moerk:{n:'Mørk',vand:'#15232c',land:'#2b2c2f',skov:'#2b3a31',by:'#36373b',kant:'#4b4d52',tekst:'#f4ece0',halo:'#1b1c1e',vandtekst:'#a9cbdc',bane:'#a19b93',graense:'#8f8a84',vej:VEJE('#47494e','#505257','#5f6268','#73767c','#8b8e94')},
minimal:{n:'Minimalistisk',vand:'#dfe6e9',land:'#ffffff',skov:'',by:'',kant:'#d9d9d9',tekst:'#231f20',halo:'#ffffff',vandtekst:'#4d6a77',bane:'',graense:'#a8a8a8',vej:VEJE('#eceae7','#e5e2de','#dbd8d3','#cfcbc5','#bdb8b0')}};
const FARVENAVN={land:'Land',vand:'Vand',skov:'Skov',by:'Bebyggelse',vej:'Veje'},hex=v=>/^#[0-9a-f]{6}$/i.test(v||'');
/* Den valgte stil med journalistens egne farver oven på */
function stilAf(P){let K=P.kort,F={...(STILE[K.stil]||STILE.lys)},E=K.farver;for(let k in FARVENAVN)if(hex(E[k])){if(k==='vej')F.vej=F.vej.map(v=>[...v.slice(0,3),E.vej]);else F[k]=E[k]}F.mk=hex(K.mfarve)?K.mfarve:ACC;F.rute=hex(P.rute.farve)?P.rute.farve:'#0064af';return F}
const lum=h=>{let c=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.03928?v/12.92:((v+.055)/1.055)**2.4);return .2126*c[0]+.7152*c[1]+.0722*c[2]},påFarve=h=>lum(h)>.22?'#231f20':'#ffffff';
const FORM={a:{n:'Klassisk',h:720},b:{n:'Kort øverst',h:720},c:{n:'Lodret fortælling',h:800},d:{n:'Oversigtskort',h:720},e:{n:'Tidslinje',h:720},f:{n:'Kort med tekstboks',h:800}},KW=1280,ACC='#f58b1b';
const SORT='#231f20';
const mærke=(P,i)=>P.kort.mark==='bogstav'?(i<26?String.fromCharCode(65+i):String(i+1)):String(i+1);
const harSted=s=>Number.isFinite(s.lat)&&Number.isFinite(s.lon);
/* Det præcise sted. Må kun bruges i redigeringen, aldrig i den færdige kode */
const xy=s=>PROJ.frem([s.lon,s.lat]);

/* ---------- Sløring. Alt i den færdige kode bruger vist(), så det præcise sted ikke kan regnes ud ---------- */
const PRAECIS={praecis:'Præcis placering',omtrent:'Omtrentlig placering',s500:'Sløret, cirkel på 500 meter',s1000:'Sløret, cirkel på 1 km',s2000:'Sløret, cirkel på 2 km'};
const slørR=s=>/^s\d+$/.test(s.praec)?+s.praec.slice(1):0;
/* Forskydningen trækkes tilfældigt én gang og genbruges. Ellers kunne flere udgivelser af samme sted sammenlignes, til stedet var fundet */
function sikrForskydning(s,alle=[]){let r=slørR(s);if(!r||s.forskyd&&Math.hypot(...s.forskyd)<=r*.8)return;if(harSted(s)){let[x,y]=xy(s),n=alle.find(o=>o!==s&&harSted(o)&&o.forskyd&&slørR(o)&&Math.hypot(xy(o)[0]-x,xy(o)[1]-y)<100&&Math.hypot(...o.forskyd)<=r*.8);if(n){s.forskyd=n.forskyd.slice();return}}
let t=crypto.getRandomValues(new Uint32Array(2)),d=r*(.25+.55*Math.sqrt(t[0]/2**32)),v=t[1]/2**32*2*Math.PI;s.forskyd=[Math.round(d*Math.cos(v)),Math.round(d*Math.sin(v))]}
function vist(s){let[x,y]=xy(s);if(!slørR(s))return[x,y];if(!s.forskyd)sikrForskydning(s);return[Math.round((x+s.forskyd[0])/10)*10,Math.round((y+s.forskyd[1])/10)*10]}
/* Et stops udsnit: midte og bredde i meter. Et sløret stop vises altid med cirklen i midten, da et selvvalgt udsnit kunne røbe stedet */
const udsnit=s=>{let r=slørR(s),[x,y]=s.midte&&!r?PROJ.frem(s.midte):vist(s);return{x,y,b:Math.max(s.bredde,r*3.4)}};
function oversigtUdsnit(P,h){if(P.midte){let[x,y]=PROJ.frem(P.midte);return{x,y,b:P.bredde}}
let p=P.stop.filter(s=>!s.skjult&&harSted(s)).flatMap(s=>{let[x,y]=vist(s),r=slørR(s);return r?[[x-r,y-r],[x+r,y+r]]:[[x,y]]});for(let b of ben(P))if(b.p&&b.t!=='lige')for(let i=0;i<b.p.length;i+=2)p.push([b.p[i],b.p[i+1]]);for(let t of P.tegn)if(!t.ved)p.push(...tegnPunkter(t));
if(!p.length){let[x,y,b]=udstræk(['Slagelse','Sorø','Næstved','Faxe','Vordingborg']);return{x,y,b:b*Math.max(1,1000/h)}}
let x0=1/0,x1=-1/0,y0=1/0,y1=-1/0;for(let[x,y]of p){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return{x:(x0+x1)/2,y:(y0+y1)/2,b:Math.max(2400,(x1-x0)*1.5,(y1-y0)*KW/h*1.55)}}

/* ---------- Geometri ---------- */
const areal=p=>{let a=0;for(let i=0,n=p.length,k=n-2;i<n;k=i,i+=2)a+=p[k]*p[i+1]-p[i]*p[k+1];return a/2};
const vend=p=>{let u=[];for(let i=p.length-2;i>=0;i-=2)u.push(p[i],p[i+1]);return u};
function stiTekst(p,luk){let x=Math.round(p[0]),y=Math.round(p[1]),t='M'+x+' '+y,l='';for(let i=2;i<p.length;i+=2){let a=Math.round(p[i]),b=Math.round(p[i+1]);if(a===x&&b===y)continue;let q=a-x,w=b-y;l+=(l&&q>=0?' ':'')+q+(w<0?'':' ')+w;x=a;y=b}return l?t+'l'+l+(luk?'z':''):''}
/* Samler linjestykker, der mødes ende mod ende, så koden fylder mindre */
function saml(l){let ender=new Map,nøgle=(x,y)=>Math.round(x)+','+Math.round(y),brugt=new Uint8Array(l.length),ud=[];
l.forEach((p,i)=>{for(let e of[0,1]){let k=e?nøgle(p.at(-2),p.at(-1)):nøgle(p[0],p[1]);(ender.get(k)||ender.set(k,[]).get(k)).push([i,e])}});
l.forEach((p,i)=>{if(brugt[i])return;brugt[i]=1;let r=p.slice();for(let side=0;side<2;side++){for(;;){let k=nøgle(r.at(-2),r.at(-1)),n=ender.get(k);if(!n||n.length!==2)break;let m=n.find(([j])=>!brugt[j]);if(!m)break;brugt[m[0]]=1;let q=m[1]?vend(l[m[0]]):l[m[0]];for(let j=2;j<q.length;j++)r.push(q[j])}r=vend(r)}ud.push(r)});return ud}
const længde=p=>{let l=0;for(let i=2;i<p.length;i+=2)l+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return l};
/* Dele af en linje i kortenheder, der rammer klippeboksen */
function klipLinje(p,c){let ud=[],run=null;for(let i=2;i<p.length;i+=2){let a=p[i-2],b=p[i-1],x=p[i],y=p[i+1];if(Math.max(a,x)<c[0]||Math.min(a,x)>c[2]||Math.max(b,y)<c[1]||Math.min(b,y)>c[3]){run=null;continue}
/* lange stykker skæres til, så fjerne steder ikke står i koden */let t0=0,t1=1,dx=x-a,dy=y-b,ude=false;for(let[q,r]of[[-dx,a-c[0]+40],[dx,c[2]+40-a],[-dy,b-c[1]+40],[dy,c[3]+40-b]]){if(!q){if(r<0)ude=true}else{let t=r/q;if(q<0)t0=Math.max(t0,t);else t1=Math.min(t1,t)}}if(ude||t0>t1){run=null;continue}
if(!run||t0>0)ud.push(run=[a+dx*t0,b+dy*t0]);run.push(a+dx*t1,b+dy*t1);if(t1<1)run=null}return ud}
function linjeDele(P,i,f,c){let q=P.xy,p=[];for(let j=P.fra[i];j<P.fra[i+1];j++)p.push(...f(q[2*j],q[2*j+1]));return klipLinje(p,c)}
function fladeSti(K,klasser,f,c,m,mindst,tol){let d='';for(let q of K.flader){if(!klasser.includes(q.k))continue;for(let r=q.r;r<q.r+q.n;r++){if(!rammer(K.R.box,r,m))continue;let p=[];for(let j=K.R.fra[r];j<K.R.fra[r+1];j++)p.push(...f(K.R.xy[2*j],K.R.xy[2*j+1]));
p=klip(p,c);if(p.length<6)continue;let a=areal(p);if(Math.abs(a)<mindst)continue;p.push(p[0],p[1]);p=forenkl(p,tol);p.length-=2;if(p.length<6)continue;/* yderringe én vej og huller den anden, så naboflader ikke ophæver hinanden */
if((areal(p)>0)===(r>q.r))p=vend(p);d+=stiTekst(p,1)}}return d}
/* Skubber markører fra hinanden, når de ellers ville dække hinanden. Den aktive bliver liggende, og en tynd streg viser det rigtige sted */
function spred(st,aktiv,h,A){st.forEach(s=>s.v=s.q.slice());for(let n=0;n<60;n++){let rørt=false;for(let i=0;i<st.length;i++)for(let j=i+1;j<st.length;j++){let a=st[i],b=st[j],dx=b.v[0]-a.v[0],dy=b.v[1]-a.v[1],d=Math.hypot(dx,dy);if(d>=A-.5)continue;rørt=true;if(d<1){let v=i*2.4+.6;dx=Math.cos(v);dy=Math.sin(v);d=1}let m=(A-d)/d,fa=a.i===aktiv?0:b.i===aktiv?1:.5;a.v[0]-=dx*m*fa;a.v[1]-=dy*m*fa;b.v[0]+=dx*m*(1-fa);b.v[1]+=dy*m*(1-fa)}for(let s of st)if(s.q[0]>=0&&s.q[1]>=0&&s.q[0]<=KW&&s.q[1]<=h){s.v[0]=clamp(s.v[0],44,KW-44);s.v[1]=clamp(s.v[1],44,h-44)}if(!rørt)break}}

/* ---------- Tegninger: linje, pil, område og cirkel ---------- */
const nyTegning=(t,x={})=>({id:crypto.randomUUID?.()||String(Math.random()),t,l:[],r:0,farve:t==='område'||t==='cirkel'?'#f58b1b':'#0064af',bredde:6,stiplet:false,tekst:'',ved:'',...x});
function tegnPunkter(t){let p=t.l.map(q=>PROJ.frem(q));return t.t==='cirkel'&&p[0]?[[p[0][0]-t.r,p[0][1]-t.r],[p[0][0]+t.r,p[0][1]+t.r]]:p}
/* Pilens spids: de sidste punkter i kortenheder og størrelsen */
function pilespids(p,z){let n=p.length,x=p[n-2],y=p[n-1],i=n-4;while(i>0&&Math.hypot(p[i]-x,p[i+1]-y)<z)i-=2;let v=Math.atan2(y-p[i+1],x-p[i]),a=[[0,0],[-z,-z*.55],[-z,z*.55]];return a.map(([b,c])=>[x+b*Math.cos(v)-c*Math.sin(v),y+b*Math.sin(v)+c*Math.cos(v)])}

/* ---------- Kort som SVG ---------- */
const NÅL='M0 0C-7-16-34-30-34-56A34 34 0 1 1 34-56C34-30 7-16 0 0Z';
/* ekstra: så meget kort tegnes der over og under udsnittet. Det er skjult på telefon og fylder kolonnen ud på brede skærme. Målestok, nordpil og oversigt lægges da som løse hjørner, så de altid ligger i kortets kant */
function kortSVG(P,u,aktiv,p,navn,h,ekstra=0){let F=stilAf(P),k=KW/u.b,x0=u.x-u.b/2,y0=u.y+h/k/2,f=(x,y)=>[(x-x0)*k,(y0-y)*k],m=[x0-12/k,y0-(h+12)/k,x0+(KW+12)/k,y0+12/k],ov=u.b>8000,fjern=u.b>45000,tol=ekstra>0?1.7:ov?1.3:.9,T=P.kort,mini_=T.stil==='minimal';
let inde=m[0]>=area[0]&&m[1]>=area[1]&&m[2]<=area[2]&&m[3]<=area[3];
let løs=ekstra>0,E=inde?Math.floor(Math.max(0,Math.min(ekstra,(m[1]-area[1])*k,(area[3]-m[3])*k))):ekstra,c=[-12,-12-E,KW+12,h+12+E];m=[m[0],m[1]-E/k,m[2],m[3]+E/k];
let o='<rect'+(E?' y="'+-E+'"':'')+' width="'+KW+'" height="'+(h+2*E)+'" fill="'+F.vand+'"/>',sti=(d,a)=>d?'<path '+a+' d="'+d+'"/>':'';
if(!inde)o+=sti(fladeSti(DM,[0,4],f,c,m,30,1.3),'fill="'+F.land+'" stroke="'+(T.kommuner?F.kant:F.land)+'" stroke-width="2"');
else for(let[kl,far,a]of[[0,F.land,20],[2,F.by,250],[1,F.skov,350],[3,F.vand,90]])if(far)o+=sti(fladeSti(D,[kl],f,c,m,a*(fjern?4:ov?2:1),tol),'fill="'+far+'"');
let linjer=kl=>{let l=[];D.kl.forEach((x,i)=>{if(kl.includes(x)&&rammer(D.L.box,i,m))l.push(...linjeDele(D.L,i,f,c))});return saml(l).filter(q=>længde(q)>(fjern?14:6)).map(q=>stiTekst(forenkl(q,tol))).join('')};
o+='<g fill="none" stroke-linejoin="round" stroke-linecap="round">';
if(inde&&!fjern)o+=sti(linjer([11]),'stroke="'+F.vand+'" stroke-width="'+(ov?3:5)+'"');
if(inde&&T.kommuner)o+=sti(linjer([14]),'stroke="'+F.graense+'" stroke-width="3" stroke-dasharray="3 9"');
if(u.b<130000)for(let[kl,a,b,far]of F.vej){let w=ov?a:b;if(w&&!(fjern&&kl[0]>3)&&!(mini_&&kl[0]>4&&u.b>3000))o+=sti(linjer(kl),'stroke="'+far+'" stroke-width="'+(fjern?w*.6:w)+'"')}
if(T.jernbane&&F.bane&&u.b<60000)o+=sti(linjer([10]),'stroke="'+F.bane+'" stroke-width="'+(ov?3:4)+'" stroke-dasharray="14 8" stroke-linecap="butt"');
let syn=P.stop.filter(s=>!s.skjult),aktId=aktiv==null?'':syn[aktiv]?.id,opt=[],ram=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1],skrift='';
/* Tegninger */
let tekst=(x,y,t,z,far=F.tekst,kl='y',x2='',anker='middle')=>'<text class="'+p+kl+'" x="'+Math.round(x)+'" y="'+Math.round(y)+'" font-size="'+z+'"'+(far===F.tekst?'':' fill="'+far+'"')+(anker==='middle'?'':' text-anchor="'+anker+'"')+x2+'>'+esc(t)+'</text>';
for(let t of P.tegn){if(t.ved&&t.ved!==aktId)continue;let q=t.l.flatMap(a=>f(...PROJ.frem(a))),st='stroke="'+t.farve+'" stroke-width="'+t.bredde+'"'+(t.stiplet?' stroke-dasharray="'+t.bredde*2.2+' '+t.bredde*2.2+'"':''),mid;
if(t.t==='cirkel'){if(!q.length)continue;let r=t.r*k;if(q[0]+r<0||q[0]-r>KW||q[1]+r<-E||q[1]-r>h+E)continue;o+='<circle cx="'+Math.round(q[0])+'" cy="'+Math.round(q[1])+'" r="'+Math.round(r)+'" fill="'+t.farve+'" fill-opacity=".18" '+st+'/>';mid=[q[0],q[1]-r-14]}
else if(t.t==='område'){if(q.length<6)continue;let w=klip(q.slice(),[-60,-60-E,KW+60,h+60+E]);if(w.length<6)continue;o+=sti(stiTekst(w,1),'fill="'+t.farve+'" fill-opacity=".18" '+st);mid=[0,0];for(let i=0;i<w.length;i+=2){mid[0]+=w[i]*2/w.length;mid[1]+=w[i+1]*2/w.length}}
else{if(q.length<4)continue;let d=klipLinje(q,c);if(!d.length)continue;o+=sti(d.map(a=>stiTekst(forenkl(a,1))).join(''),st);if(t.t==='pil'&&q.at(-2)>c[0]&&q.at(-2)<c[2]&&q.at(-1)>c[1]&&q.at(-1)<c[3])o+='<path d="M'+pilespids(q,20+t.bredde*2.4).map(a=>a.map(Math.round).join(' ')).join('L')+'z" fill="'+t.farve+'" stroke="'+t.farve+'" stroke-width="3"/>';let g=d.sort((a,b)=>længde(b)-længde(a))[0],i=(g.length>>2)*2;mid=[(g[i]+g[Math.max(0,i-2)])/2,(g[i+1]+g[Math.max(1,i-1)])/2-18]}
let gs=tegnPunkter(t);if(t.tekst&&Math.hypot(Math.max(...gs.map(a=>a[0]))-Math.min(...gs.map(a=>a[0])),Math.max(...gs.map(a=>a[1]))-Math.min(...gs.map(a=>a[1])))*k>70){let b=t.tekst.length*34*.56,x=clamp(mid[0],b/2+12,KW-b/2-12),y=mid[1]<-E||mid[1]>h+E||mid[1]>-50&&mid[1]<h+50?clamp(mid[1],46,h-20):mid[1];opt.push([x-b/2-8,y-32,x+b/2+8,y+12]);skrift+=tekst(x,y,t.tekst,34)}}
/* Forbindelser mellem stop. Kun de synlige stykker kommer med i koden */
for(let b of ben(P)){if(!b.p||P.rute.gradvis&&aktiv!=null&&b.i>aktiv)continue;let q=[];for(let i=0;i<b.p.length;i+=2)q.push(...f(b.p[i],b.p[i+1]));let d=klipLinje(q,c).map(a=>stiTekst(forenkl(a,1.2))).join('');if(b.t==='lige'||b.t==='bue')o+=sti(d,'stroke="'+F.tekst+'" stroke-width="5" stroke-dasharray="2 13"');else o+=sti(d,'stroke="'+F.halo+'" stroke-width="15"')+sti(d,'stroke="'+F.rute+'" stroke-width="9"')}
o+='</g>';
let M=T.mark,Z=T.mstr||1,nål=M==='naal',prik=M==='punkt',R=(prik?17:36)*Z,st=syn.map((s,i)=>({i,s,q:harSted(s)?f(...vist(s)):null})).filter(s=>s.q);spred(st,aktiv,h,(prik?40:nål?72:98)*Z);
for(let{s,i,q:[x,y]}of st){let r=slørR(s)*k;if(r&&x+r>0&&x-r<KW&&y+r>-E&&y-r<h+E)o+='<circle cx="'+Math.round(x)+'" cy="'+Math.round(y)+'" r="'+Math.round(r)+'" fill="'+(hex(s.farve)?s.farve:F.mk)+'" fill-opacity=".22" stroke="'+F.tekst+'" stroke-width="4" stroke-dasharray="12 10"/>'}
for(let e of st){let[x,y]=e.v;opt.push(e.boks=nål?[x-44*Z,y-104*Z,x+44*Z,y+14]:[x-R-26,y-R-26,x+R+26,y+R+26])}
/* Målestokken lægges i det hjørne, hvor færrest markører dækker den. Hjørner: 0 øverst til venstre, 1 øverst til højre, 2 og 3 nederst til højre og venstre */
let ms=null;if(T.maal){let v=[100000,50000,20000,10000,5000,2000,1000,500,200,100].find(v=>v*k<360)||100,l=Math.round(v*k),b=l+150,a=R*1.5+10,f_=P.form==='f';ms=[3,2,0,1].filter(i=>!(i===1&&T.nord)&&!(f_&&(i===1||i===2))).map(i=>{let x=i===1||i===2?KW-b-20:20,y=i>1?h-76:12,r=[x,y,x+b,y+64];return{i,v,l,x:x+14,y:y+30,r,n:st.filter(s=>ram([s.v[0]-a,s.v[1]-(nål?110*Z*1.4:a),s.v[0]+a,s.v[1]+a],i>1?[x,y,x+b,h+E]:[x,-E,x+b,y+64])).length}}).sort((a,b)=>a.n-b.n)[0];ms.r=[ms.r[0],ms.i<2?-E:ms.r[1],ms.r[2],ms.i>1?h+E:ms.r[3]];opt.push(ms.r)}if(T.nord)opt.push([KW-110,-E,KW,130]);
/* Oversigtskort i hjørnet med færrest markører */
let indsat='',hj_;if(T.mini&&aktiv==null){let hele=!inde||u.b>90000,[mx,my,mb]=udstræk(hele?null:SJÆLLAND),w=250,g=Math.round(hele?w*.82:w*.92),a=w/mb,hj=[[16,16],[KW-w-16,16],[KW-w-16,h-g-16],[16,h-g-16]].filter((q,i)=>!(ms&&i===ms.i)&&!(i===1&&T.nord)).map(([x,y])=>({i:x===16?y===16?0:3:y===16?1:2,g,x,y,n:st.filter(s=>s.v[0]>x-50&&s.v[0]<x+w+50&&s.v[1]>y-50&&s.v[1]<y+g+50).length})).sort((a,b)=>a.n-b.n)[0],_=hj_=hj,ff=(x,y)=>[(x-mx)*a+w/2,g/2-(y-my)*a],[rx,ry]=ff(u.x,u.y),rb=Math.max(16,u.b*a),rh=Math.max(13,u.b*h/KW*a);
indsat='<g transform="translate('+hj.x+' '+hj.y+')"><rect width="'+w+'" height="'+g+'" fill="'+F.vand+'"/>'+sti(fladeSti(DM,[0,4],ff,[2,2,w-2,g-2],[mx-mb/2,my-g/a/2,mx+mb/2,my+g/a/2],6,.8),'fill="'+F.land+'" stroke="'+F.kant+'" stroke-width=".6"')+'<rect width="'+w+'" height="'+g+'" fill="none" stroke="'+F.tekst+'" stroke-width="4"/><rect x="'+Math.round(rx-rb/2)+'" y="'+Math.round(ry-rh/2)+'" width="'+Math.round(rb)+'" height="'+Math.round(rh)+'" fill="'+F.mk+'" fill-opacity=".45" stroke="'+F.tekst+'" stroke-width="3"/></g>';opt.push([hj.x-8,hj.i<2?-E:hj.y-8,hj.x+w+8,hj.i<2?hj.y+g+8:h+E])}
/* Navne: vigtigste først, og intet overlap med markører eller andre navne */
let brugt=new Set,/* intet navn ligger hen over kanten af telefonens udsnit */fri=r=>r[0]>8&&r[2]<KW-8&&(løs&&P.form==='f'?r[1]>92&&r[3]<h-92/* brede skærme beskærer her */:r[1]>8&&r[3]<h-8||(r[1]>8-E&&r[3]<-8||r[1]>h+8&&r[3]<h+E-8))&&!opt.some(a=>ram(a,r));
if(T.etiket)for(let{s,i,boks:egen,v:[x,y]}of st){if(!s.sted||s.etiket==='skjul'||x<0||y<-E||x>KW||y>h+E)continue;let b=s.sted.length*34*.56,d=R+14,my=nål?y-56*Z:y,A={h:[x+d,my+12,'start',x+d,x+d+b],v:[x-d,my+12,'end',x-d-b,x-d],o:[x,nål?y-100*Z:y-d-6,'middle',x-b/2,x+b/2],u:[x,y+(nål?36:d+28),'middle',x-b/2,x+b/2]},boks=q=>[q[3]-6,q[1]-32,q[4]+6,q[1]+12],valg=s.etiket&&A[s.etiket]?[A[s.etiket]]:['h','v','o','u'].map(n=>A[n]),q=s.etiket?valg[0]:valg.find(q=>{let r=boks(q);return r[0]>4&&r[2]<KW-4&&r[1]>4-E&&r[3]<h+E-4&&!opt.some(a=>a!==egen&&ram(a,r))})||valg.find(q=>{let r=boks(q);return r[0]>4&&r[2]<KW-4});if(!q)continue;opt.push(boks(q));brugt.add(s.sted);skrift+=tekst(q[0],q[1],s.sted,34,F.tekst,'y','',q[2])}
if(T.navne){let kand=inde?D.steder.filter(s=>s.t<7&&(T.smaa||![3,4].includes(s.t))&&!(mini_&&s.t>2&&s.t!==6)&&!(ov&&s.t===3&&s.r<12)&&!(fjern&&(s.t>2&&s.t!==6||s.t===2&&s.r<14))).map(s=>({n:s.n,t:s.t,v:(s.t===6?-1:s.t===5?2:s.t)*100-s.r,q:f(s.x,s.y)})):BYER.filter(b=>b.p>(u.b>250000?28000:u.b>120000?9000:u.b>50000?2500:0)).map(b=>({n:b.n,t:b.p>20000?1:b.p>3000?2:3,v:-b.p,q:f(b.x,b.y)}));
for(let{n,t,q:[x,y]}of kand.filter(({q:[x,y]})=>x>0&&x<KW&&y>-E&&y<h+E).sort((a,b)=>a.v-b.v||a.n.localeCompare(b.n,'da'))){if(brugt.has(n)||brugt.size>=(E?40:26))continue;let z=t<2?46:t===2||t===6?36:31,zm=t===3||t===4||t===5?z:Math.max(z,50)/* skriften er 50 på telefoner */,b=n.length*zm*.56,r=[[0,0],[0,-75],[0,85],[b/2+70,0],[-b/2-70,0],[b/2+40,-60],[-b/2-40,-60],[b/2+40,70],[-b/2-40,70]].map(([i,j])=>[x+i-b/2-8,y+j-zm*.8,x+i+b/2+8,y+j+zm*.4,x+i,y+j]).find(fri);
if(!r)continue;opt.push(r);brugt.add(n);skrift+=tekst(r[4],r[5],n,z,t===6?F.vandtekst:F.tekst,t===3||t===4||t===5?'z':'y',t===6?' font-style="italic"':'')}}
/* Vejnavne på de nære kort: langs det længste nogenlunde lige stykke */
if(T.vejnavne&&inde&&u.b<6500){let V=[];D.G.forEach((ix,g)=>{let n=vejnavn(g);if(!n)return;let bedst=null,z=26,w=n.length*z*.53+26;for(let i of ix){let kl=D.kl[i];if(kl>7||mini_&&kl>4&&u.b>3000||!rammer(D.L.box,i,m))continue;for(let q of linjeDele(D.L,i,f,[20,20-E,KW-20,h-20+E]))for(let a=0;a<q.length-2;a+=2){let v0=Math.atan2(q[a+3]-q[a+1],q[a+2]-q[a]),l=0,j=a;while(j<q.length-2){let v=Math.atan2(q[j+3]-q[j+1],q[j+2]-q[j])-v0;v=Math.abs(Math.atan2(Math.sin(v),Math.cos(v)));if(v>.16)break;l+=Math.hypot(q[j+2]-q[j],q[j+3]-q[j+1]);j+=2}if(l>w&&(!bedst||l>bedst.l))bedst={l,a:[q[a],q[a+1]],b:[q[j],q[j+1]],kl}}}if(bedst)V.push({n,w,...bedst})});
let antal=0,set=new Set;for(let{n,w,a,b}of V.sort((a,b)=>a.kl-b.kl||b.l-a.l)){if(antal>=(E?24:16)||set.has(n))continue;let x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,v=Math.atan2(b[1]-a[1],b[0]-a[0]);if(v>Math.PI/2)v-=Math.PI;if(v<-Math.PI/2)v+=Math.PI;let kasser=[];for(let d=-w/2+14;d<=w/2-14;d+=24)kasser.push([x+d*Math.cos(v)-15,y+d*Math.sin(v)-15,x+d*Math.cos(v)+15,y+d*Math.sin(v)+15]);if(!kasser.every(fri))continue;opt.push(...kasser);set.add(n);antal++;skrift+=tekst(x,y+9,n,26,F.tekst,'z',' font-weight="500" transform="rotate('+(v*180/Math.PI).toFixed(1)+' '+Math.round(x)+' '+Math.round(y)+')"')}}
if(skrift)o+='<g text-anchor="middle" font-weight="600" fill="'+F.tekst+'" stroke="'+F.halo+'" stroke-width="7" stroke-linejoin="round" paint-order="stroke">'+skrift+'</g>';
let hjørner='',læg=(g,i,x,y,b,z)=>{if(!løs){o+=g;return}hjørner+='<svg class="'+p+'hj" aria-hidden="true" viewBox="'+[x,y,b,z].join(' ')+'" font-family="inherit" style="position:absolute;'+(i<2?'top:0;':'bottom:0;')+(i%3?'right:0;':'left:0;')+'width:'+(100*b/KW).toFixed(2)+'%!important">'+g+'</svg>'};
if(ms){let{i,v,l,x,y}=ms,b=l+250;læg('<path d="M'+x+' '+y+'v14h'+l+'v-14" fill="none" stroke="'+F.tekst+'" stroke-width="5"/><text class="'+p+'q" x="'+(x+16+l)+'" y="'+(y+18)+'" font-size="30" fill="'+F.tekst+'" stroke="'+F.halo+'" stroke-width="7" paint-order="stroke">'+(v>=1000?v/1000+' km':v+' m')+'</text>',i,i%3?KW-b:0,i<2?0:h-90,b,90)}
if(T.nord)læg('<g transform="translate('+(KW-58)+' 20)"><path d="M0 0L18 52 0 42-18 52Z" fill="'+F.tekst+'" stroke="'+F.halo+'" stroke-width="4" paint-order="stroke"/><text y="86" font-size="34" font-weight="700" text-anchor="middle" fill="'+F.tekst+'" stroke="'+F.halo+'" stroke-width="7" paint-order="stroke">N</text></g>',1,KW-120,0,120,130);
if(indsat)læg(indsat,hj_.i,hj_.i%3?KW-290:0,hj_.i<2?0:h-hj_.g-32,290,hj_.g+32);
let ud=([x,y])=>x<-40||y<-E-40||x>KW+40||y>h+E+40;
if(!nål)for(let{q:[a,b],v:[x,y]}of st)if(Math.hypot(a-x,b-y)>14&&a>0&&b>-E&&a<KW&&b<h+E)o+='<path d="M'+Math.round(a)+' '+Math.round(b)+'L'+Math.round(x)+' '+Math.round(y)+'" stroke="'+F.tekst+'" stroke-width="4"/><circle cx="'+Math.round(a)+'" cy="'+Math.round(b)+'" r="8" fill="'+F.tekst+'"/>';
for(let{i,s,v}of st.slice().sort((a,b)=>(a.i===aktiv)-(b.i===aktiv)||b.i-a.i)){if(ud(v))continue;let på=aktiv==null||i===aktiv,far=på?(hex(s.farve)?s.farve:F.mk):'#ffffff',t=esc(mærke(P,i)),tf=påFarve(far),om=s.praec==='omtrent'?' stroke-dasharray="9 6"':'',kant=T.stil==='moerk'&&på?'#ffffff':SORT;
o+='<g transform="translate('+Math.round(v[0])+' '+Math.round(v[1])+')'+(Z===1?'':' scale('+Z+')')+'"><g class="'+p+'m">'+(nål?(i===aktiv?'<circle r="13" fill="'+F.tekst+'"/>':'')+'<path d="'+NÅL+'" fill="'+far+'" stroke="'+kant+'" stroke-width="5"'+om+'/><text y="-43" font-size="38" font-weight="700" text-anchor="middle" fill="'+tf+'">'+t+'</text>':
prik?(i===aktiv?'<circle r="31" fill="none" stroke="'+F.tekst+'" stroke-width="5"/>':'')+'<circle r="17" fill="'+far+'" stroke="'+kant+'" stroke-width="5"'+om+'/>':
(i===aktiv?'<circle r="50" fill="none" stroke="'+F.tekst+'" stroke-width="6"/>':'')+'<circle r="36" fill="'+far+'" stroke="'+kant+'" stroke-width="5"'+om+'/><text y="14" font-size="'+(t.length>2?30:40)+'" font-weight="700" text-anchor="middle" fill="'+tf+'">'+t+'</text>')+'</g></g>'}
return{svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+KW+' '+h+'" width="100%"'+(E?' overflow="visible"':'')+' role="img" aria-label="'+esc(navn)+'" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" style="display:block;width:100%;height:auto'+(E?';overflow:visible':'')+'">'+o+'</svg>',hjørner,hoej:(h+2*E)/KW,pkt:st.map(({i,v:[x,y]})=>({i,x:100*x/KW,y:100*(nål?y-54*Z:y)/h})),grov:!inde}}
/* Forklaringen under kortet. En lige eller buet linje må aldrig fremstå som en kørt rute */
function rutenote(P){let t=new Set(ben(P).filter(b=>b.p).map(b=>b.t)),u=[];if(t.has('lige')||t.has('bue'))u.push('Den prikkede linje er ikke en rute.');if(['bil','cykel','gang'].some(x=>t.has(x)))u.push('Ruten er beregnet ad vejnettet og viser ikke nødvendigvis, hvor nogen har kørt eller gået.');if(t.has('tog'))u.push('Ruten følger jernbanen.');if(t.has('manuel'))u.push('Ruten er indtegnet af redaktionen.');return u.join(' ')}

/* ---------- Tekst ---------- */
const godtLink=u=>{try{let x=new URL(/^[\w.-]+\.[a-zæøå]{2,}([/?#]|$)/i.test(u.trim())?'https://'+u.trim():u.trim());return/^(https?|mailto):$/.test(x.protocol)?x.href:''}catch{return''}};
function linjeTekst(t){let led=[],gem=h=>{led.push(h);return'\u0001'+(led.length-1)+'\u0001'};
t=t.replaceAll('\u0001','').replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g,(a,n,u)=>{let l=godtLink(u);return l?gem('<a href="'+esc(l)+'">'+esc(n)+'</a>'):a});
t=esc(t).replace(/\*\*(?=\S)(.+?)(?<=\S)\*\*/g,'<strong>$1</strong>').replace(/\*(?=\S)([^*]+?)(?<=\S)\*/g,'<em>$1</em>');return t.replace(/\u0001(\d+)\u0001/g,(_,i)=>led[i])}
/* **fed**, *kursiv*, [tekst](link), linjer med "- " og tom linje mellem afsnit */
function rig(t,af,li){let ud='';for(let b of String(t||'').replace(/\r/g,'').split(/\n\s*\n/)){let l=b.split('\n').filter(x=>x.trim()),buf=[],pkt=[],tøm=()=>{if(buf.length)ud+=af(buf.map(linjeTekst).join('<br>'));if(pkt.length)ud+=li(pkt.map(linjeTekst));buf=[];pkt=[]};
for(let x of l){let m=x.match(/^\s*[-•]\s+(.*)$/);if(m){if(buf.length)tøm();pkt.push(m[1])}else{if(pkt.length)tøm();buf.push(x.trim())}}tøm()}return ud}
const MDR=['januar','februar','marts','april','maj','juni','juli','august','september','oktober','november','december'];
const datoTekst=d=>{let m=/^(\d{4})-(\d\d)-(\d\d)$/.exec(d||'');return m?+m[3]+'. '+MDR[m[2]-1]+' '+m[1]:''};
const tidTekst=(d,t)=>[datoTekst(d),t?'kl. '+t.replace(':','.'):''].filter(Boolean).join(' ');

/* ---------- Udseende ---------- */
const SKRIFT={system:['Systemets skrift',"system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif"],arial:['Arial eller Helvetica','Helvetica,Arial,sans-serif'],georgia:['Georgia',"Georgia,'Times New Roman',serif"],arv:['Avisens egen skrift',''],egen:['Anden skrift','']};
/* Skabelonen bestemmer opstillingen, farvetemaet kun farver og skrift */
const OPST={spor:{n:'Spor',t:'Numre som stationer på en linje'},linje:{n:'Linje',t:'En tynd linje viser, hvor langt man er'},bjaelke:{n:'Bjælke',t:'Numre på en farvet bjælke'},felt:{n:'Felt',t:'Kort og tekst i hver sit felt'}};
const UDSTD={skab:'spor',skrift:'system',egen:'',str:1,rub:1,tekst:'#231f20',bund:'#f7efe3',flade:'#fcf9f4',boks:'#ffffff',bar:'#231f20',accent:'#f58b1b',knap:'#f58b1b',luft:'normal',maks:0,korth:'',hjoerne:9,kilde:'stop',numre:true,nav:true};
const SKAB={sj:{n:'SJ',t:'Orange på creme som de andre værktøjer',u:{},stil:'lys',mark:'#f58b1b'},
nyhed:{n:'Klassisk nyhed',t:'Hvid bund og blå knapper',u:{bund:'#ffffff',flade:'#f6f6f4',accent:'#0064af',knap:'#0064af'},stil:'lys',mark:'#0064af'},
breaking:{n:'Breaking',t:'Rødt og store rubrikker',u:{bund:'#ffffff',flade:'#f7f4f3',bar:'#b3121d',accent:'#231f20',knap:'#b3121d',rub:1.2,luft:'taet',hjoerne:0},stil:'graa',mark:'#b3121d'},
reportage:{n:'Reportage',t:'Georgia, god luft og store billeder',u:{bund:'#fbfaf7',flade:'#f3f1ec',skrift:'georgia',accent:'#007365',knap:'#007365',bar:'#22302d',luft:'luftig',rub:1.2,str:1.1},stil:'lys',mark:'#007365'},
historisk:{n:'Historisk fortælling',t:'Georgia på varm papirfarve',u:{bund:'#f3e8d2',flade:'#faf3e3',boks:'#fffaf0',skrift:'georgia',tekst:'#33261a',bar:'#4a3624',accent:'#8a4b1f',knap:'#8a4b1f',rub:1.1,hjoerne:3},stil:'almindelig',mark:'#8a4b1f'},
minimal:{n:'Minimalistisk',t:'Hvidt, gråt og sort',u:{bund:'#ffffff',flade:'#ffffff',bar:'#ededed',accent:'#231f20',knap:'#231f20',hjoerne:0},stil:'minimal',mark:'#231f20'},
moerk:{n:'Mørkt tema',t:'Mørk bund og mørkt kort',u:{bund:'#1f2023',flade:'#27282c',boks:'#34363b',tekst:'#f4ece0',bar:'#121315',accent:'#f58b1b',knap:'#f58b1b'},stil:'moerk',mark:'#f58b1b'}};
const blend=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*t+parseInt(b.slice(i,i+2),16)*(1-t)).toString(16).padStart(2,'0')).join('');
const kontrast=(a,b)=>{let x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
function udseendeAf(P){let U={...UDSTD,...P.ud},d=.72;while(d<1&&(kontrast(blend(U.tekst,U.bund,d),U.bund)<4.6||kontrast(blend(U.tekst,U.flade,d),U.flade)<4.6||U.skab==='felt'&&kontrast(blend(U.tekst,U.bund,d),U.boks)<4.6))d+=.04;U.dæmp=blend(U.tekst,U.bund,Math.min(1,d));U.kant=blend(U.tekst,U.bund,.16);U.hov=blend(U.accent,U.boks,.25);U.påKnap=påFarve(U.knap);U.påAcc=påFarve(U.accent);U.påBar=påFarve(U.bar);U.fam=U.skrift==='egen'?U.egen.replace(/[^\p{L}\d ,'-]/gu,'').trim()+(U.egen.trim()?',':'')+'sans-serif':SKRIFT[U.skrift][1];U.pad={taet:14,normal:18,luftig:26}[U.luft];return U}
const korth=P=>+(P.ud.korth||0)||FORM[P.form].h;

/* ---------- CSS. p er fortællingens eget præfiks ---------- */
/* a er det aktuelle stop, fo er dem før */
function opstilling(r,p,U,h2){let n=r+' .'+p+'n',svag=blend(U.tekst,U.bund,.22);return{
spor:`${n} label:first-child{justify-content:flex-start}
${n} span{background:${U.boks};border:2px solid ${blend(U.tekst,U.bund,.5)};color:${U.tekst}}
${n} label+label::after{content:'';position:absolute;right:50%;top:21px;width:100%;height:2px;background:${svag};pointer-events:none}
${n} label:first-child+label::after{width:200%}
${n} .${p}fo+label::after{background:${U.accent}}
${n} .${p}fo span{border-color:${U.accent}}
${n} label:not(.${p}a):hover span{background:${U.hov}}
${n} .${p}a span{background:${U.accent};border-color:${U.tekst};color:${U.påAcc}}`,
linje:`${r} .${p}r~* .${p}n{gap:0 4px;padding:0 ${U.pad}px}
${n} label{height:28px}
${n} label:first-child{grid-column:auto}
${n} label:first-child span{padding:0}
${n} span{width:100%;min-width:0;height:5px;padding:0;border-radius:3px;background:${svag};font-size:0}
${n} .${p}fo span{background:${U.accent}}
${n} label:not(.${p}a):hover span{background:${U.tekst}}
${n} .${p}a span{height:11px;border-radius:6px;background:${U.accent}}`,
bjaelke:`${n} label:first-child{justify-content:flex-start}
${r} .${p}r~* .${p}n{background:${U.bar}}
${n} span{color:${U.påBar}}
${n} label:not(.${p}a):hover span{background:${blend(U.påBar,U.bar,.2)}}
${n} .${p}a span{background:${U.accent};color:${U.påAcc}}`,
felt:`${r} .${p}r~* .${p}n{margin:12px 12px 0;padding:2px 4px;border-radius:${h2}px;background:${blend(U.tekst,U.bund,.09)}}
${n} label{height:40px}
${n} span{width:100%;border-radius:${Math.max(0,h2-2)}px;color:${U.tekst}}
${n} label:not(.${p}a):hover span{background:${blend(U.tekst,U.bund,.18)}}
${n} .${p}a span{background:${U.boks};box-shadow:inset 0 0 0 2px ${U.accent}}
${r} .${p}u.${p}u{background:${U.bund}}
${r} .${p}u .${p}k{margin:12px 12px 0;border-radius:${h2}px}
${r} .${p}j>.${p}b{margin:12px;background:${U.boks};border:1px solid ${U.kant};border-radius:${h2}px}
${r} .${p}b .${p}e{background:${U.bund}}`}[U.skab]+'\n'}
/* På smalle skærme må fortællingen ikke blive højere end skærmen. Numre, kort og knapper bliver stående, og teksten ruller imellem dem. Kræver .r~, så alt stadig vises, hvis CMS'et fjerner radioknapperne.
I en iframe er vh iframens egen højde. Den sættes af iframeKode, så her skal fortællingen blot fylde den ud */
/* Kortets højde i enheder på brede skærme, hvor det fylder kolonnen ud. Bredden er 1280 */
const EKSTRA={a:1600,d:1960,f:1000},BRED='max(440px,min(580px,92svh))';
/* Brede skærme: kortet følger fortællingens højde, og lang tekst ruller ved siden af, så der ikke bliver tomt under kortet */
function bred(r,p,U,F,iframe){let y=F==='d',ydre=r+' .'+p+'r~.'+p+(y?'do':'ps'),ps=r+(y?' .'+p+'r~.'+p+'do>.':' .'+p+'r~.')+p+'ps',u=y?ydre+'>.'+p+'u':ps+' .'+p+'u',fm=U.skab==='felt'?24:0;return`@container (min-width:640px){${ydre}{max-height:${iframe?'580px':BRED}}
${y?`${ydre}{grid-template-rows:minmax(0,1fr)}${ps}{min-height:0}`:''}
${ps}{grid-template-rows:minmax(0,1fr)}
${ps} .${p}p{display:flex;flex-direction:column;min-height:0}
${ps} .${p}n{flex:none}
${ps} .${p}j{flex:1 1 auto;min-height:0${y?'':';grid-template-rows:minmax(0,1fr)'}}
${ps} .${p}b{min-height:0;padding-bottom:16px}
${ps} .${p}sc{flex:0 1 auto;min-height:0;overflow-y:auto;scrollbar-width:thin;padding-bottom:20px;-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),#0000);mask-image:linear-gradient(#000 calc(100% - 26px),#0000)}
${ps} .${p}g{flex:none}
${u}{display:flex;flex-direction:column;min-height:0}
${u} .${p}k{flex:1 1 auto;min-height:0;display:flex;align-items:center;max-height:calc((${F==='f'?100:58}cqi - ${fm}px)*var(--m))}
${u} .${p}c{flex:none}}`}
const SKÆRM='max(440px,min(760px,92svh))';
function smal(r,p,U,F,iframe){let y=F==='d'||F==='e',ydre=r+' .'+p+'r~.'+p+(y?'do':'ps'),ps=r+(y?' .'+p+'r~.'+p+'do>.':' .'+p+'r~.')+p+'ps';return`@container (max-width:639px){${ydre}{${iframe?'height:100vh;flex:none':'max-height:'+SKÆRM}}
${y?`${ydre}{display:flex;flex-direction:column}${ydre}>*{flex:none}${ps}{flex:0 1 auto;${iframe?'flex-grow:1;':''}min-height:0}`:''}
${ps}{grid-template-rows:minmax(0,1fr)}
${ps} .${p}p{display:flex;flex-direction:column;min-height:0}
${ps} .${p}j{display:flex;flex-direction:column;flex:1 1 auto;min-height:0}
${ps} .${p}n,${ps} .${p}u,${ps} .${p}g{flex:none}
${ps} .${p}b{flex:1 1 auto;min-height:0;padding:10px ${U.pad}px}
${ps} .${p}sc{flex:0 1 auto;min-height:0;overflow-y:auto;padding-bottom:20px;-webkit-mask-image:linear-gradient(#000 calc(100% - 26px),#0000);mask-image:linear-gradient(#000 calc(100% - 26px),#0000)}
${ps} .${p}lo{display:none}
${ps} .${p}t{font-size:${Math.round(23*U.str*U.rub)}px;margin-bottom:8px}
${ps} .${p}sc>:last-child{margin-bottom:0}
${ps} .${p}n label{height:${U.skab==='linje'?28:40}px}
${ps} .${p}n label+label::after{top:19px}
${ps} .${p}g{padding-top:4px}}`}
function css(p,P,metode,iframe,n){let r='#'+p,U=udseendeAf(P),lav=f=>Array.from({length:n+1},(_,i)=>f(i)).join(','),px=v=>Math.round(v*U.str*10)/10+'px',F=P.form,maks=U.maks||(F==='b'?760:1000),delt=F==='a'||F==='d',H=U.hjoerne,h2=Math.round(H*.78);
return`${r}{all:revert;display:block;position:relative;container-type:inline-size;box-sizing:border-box;max-width:${iframe?'none':maks+'px'};margin:${iframe?0:'24px auto'};background:${U.bund};color:${U.tekst};font-size:16px;line-height:1.5;${U.fam?'font-family:'+U.fam+';':''}text-align:left;${iframe?'border:0;min-height:100vh;display:flex;flex-direction:column':`border:1px solid ${U.kant};border-radius:${H}px`};overflow:hidden}
${r} *:not(svg,svg *){all:revert;box-sizing:border-box;font-family:inherit}
${r} *:not(svg,svg *)::before,${r} *:not(svg,svg *)::after{content:none}
${r} li::marker{color:inherit;font-weight:inherit}
${r} svg{display:block!important;width:100%!important;height:auto!important;max-width:none!important;margin:0!important}
${metode==='klik'?`${r} .${p}r{display:block!important;position:absolute;left:0;top:0;width:1px;height:100%;margin:0;opacity:0;pointer-events:none;appearance:none}
${r} .${p}r~* .${p}n{display:grid!important;grid-template-columns:repeat(auto-fit,minmax(${{linje:24,felt:32}[U.skab]||(F==='d'?32:36)}px,1fr));padding:6px 8px;overflow:hidden;background:${U.bund}}
${r} .${p}n label{display:flex;align-items:center;justify-content:center;position:relative;height:44px;font-size:15px;font-weight:600;line-height:1;cursor:pointer}
${r} .${p}n label:first-child{grid-column:span 2}
${r} .${p}n span{display:flex;align-items:center;justify-content:center;position:relative;z-index:1;min-width:32px;height:32px;padding:0 4px;border-radius:16px}
${r} .${p}n label:first-child span{padding:0 9px}
${r} .${p}r:focus-visible~* .${p}a span{outline:3px solid ${U.skab==='bjaelke'&&U.påBar==='#ffffff'?'#fff':U.tekst};outline-offset:2px}
${opstilling(r,p,U,h2)}${r} .${p}ps{display:grid;grid-template-columns:minmax(0,1fr)${iframe?';flex:1':''}}
${r} .${p}r~* .${p}p,${r} .${p}r~.${p}ps>.${p}p{grid-area:1/1;visibility:hidden;opacity:0}
${lav(i=>`${r}-r${i}:checked~* .${p}p${i}`)}{visibility:visible!important;opacity:1!important}
${r} .${p}r~* .${p}h{display:block!important;position:absolute;width:44px;height:44px;transform:translate(-50%,-50%);border-radius:50%;cursor:pointer;font-size:0}
${r} .${p}h:hover{box-shadow:0 0 0 3px ${SORT}}
${r} .${p}r~* .${p}g{display:flex!important;justify-content:space-between;gap:8px;margin-top:auto;padding-top:6px}
${r} .${p}g label{padding:10px 14px;border:1px solid ${blend(U.tekst,U.bund,.35)};border-radius:${h2}px;background:${U.boks};color:${U.tekst};font-size:15px;font-weight:600;cursor:pointer}
${r} .${p}g label:not(.${p}f):hover{background:${U.hov};color:${U.tekst}}
${r} .${p}g .${p}f{margin-left:auto;background:${U.knap};border-color:${U.knap};color:${U.påKnap}}
${r} .${p}g .${p}f:hover{text-decoration:underline;text-underline-offset:3px}
${F==='d'?`${lav(i=>`${r}-r${i}:checked~* .${p}h${i}`)}{outline:4px solid ${SORT};outline-offset:-5px}
${r} .${p}r:focus-visible~.${p}do{outline:3px solid ${U.tekst};outline-offset:-3px}`:''}
${F==='e'?`${r} .${p}r~* .${p}ti{display:flex!important;gap:0;overflow-x:auto;background:${U.flade};border-bottom:1px solid ${U.kant};padding:6px}
${r} .${p}ti label{display:block;flex:0 0 auto;max-width:210px;position:relative;padding:8px 12px 8px 30px;border-radius:${h2}px;font-size:15px;line-height:1.35;cursor:pointer}
${r} .${p}ti label:hover{background:${U.hov}}
${r} .${p}ti label::before{content:'';position:absolute;left:10px;top:13px;width:9px;height:9px;border-radius:50%;border:2px solid ${U.tekst};background:${U.boks}}
${r} .${p}ti small{display:block;font-size:13px;color:${U.dæmp}}
${r} .${p}ti b{display:block;font-weight:600}
${lav(i=>`${r}-r${i}:checked~* .${p}ti${i}`)}{background:${U.boks};box-shadow:inset 0 0 0 2px ${U.accent}}
${lav(i=>`${r}-r${i}:checked~* .${p}ti${i}::before`)}{background:${U.accent}}
${lav(i=>`${r}-r${i}:focus-visible~* .${p}ti${i}`)}{outline:3px solid ${U.tekst};outline-offset:-2px}`:''}
@media (prefers-reduced-motion:reduce){${r} .${p}p{transition:none!important}}`:`${r} .${p}d{display:block;border-top:1px solid ${U.kant};background:${U.flade}}
${r} .${p}d>summary{display:flex;align-items:center;gap:10px;padding:12px 16px;font-weight:600;font-size:17px;cursor:pointer;list-style:none;background:${U.boks};color:${U.tekst}}
${r} .${p}d>summary::-webkit-details-marker{display:none}
${r} .${p}d>summary::after{content:'Vis';margin-left:auto;font-size:14px;text-decoration:underline}
${r} .${p}d[open]>summary::after{content:'Skjul'}
${r} .${p}d>summary:hover{background:${U.hov}}
${r} .${p}d>summary:focus-visible{outline:3px solid ${U.tekst};outline-offset:-3px}
${r} .${p}d>summary small{font-size:14px;font-weight:400;color:${U.dæmp}}
${r} .${p}i{flex:none;min-width:30px;height:30px;padding:0 4px;border-radius:15px;border:2px solid ${SORT};background:${U.accent};color:${U.påAcc};text-align:center;line-height:26px;font-size:15px}`}
${r} .${p}p{display:flex;flex-direction:column;min-width:0;transition:opacity .25s}
${r} .${p}j{display:flex;flex-direction:column;flex:1;min-width:0}
${r} .${p}u{display:block;background:${U.flade}}
${r} .${p}k{display:block;position:relative;margin:0;overflow:hidden}
${r} .${p}ki{display:block;position:relative;width:100%}
${r} .${p}c{display:block;padding:5px 12px;font-size:12px;line-height:1.5;color:${U.dæmp}}
${r} .${p}c a{color:${U.dæmp}}
${r} .${p}b{display:flex;flex-direction:column;flex:1;padding:${U.pad}px;min-width:0;overflow-wrap:anywhere}
${r} .${p}o{display:block;margin:0 0 4px;font-size:${px(14)};font-weight:600;color:${U.dæmp}}
${r} .${p}t{display:block;margin:0 0 10px;font-size:${px(26*U.rub)};line-height:1.2;font-weight:700;letter-spacing:-.4px}
${r} .${p}x{display:block;margin:0 0 12px;font-size:${px(17)};line-height:1.55}
${r} .${p}w{font-size:${px(19)};line-height:1.45}
${r} .${p}l{display:block;margin:0 0 12px;padding-left:24px;font-size:${px(17)};line-height:1.55}
${r} .${p}b a{color:${U.tekst};text-decoration:underline}
${r} .${p}e{display:block;margin:0 0 12px;padding:12px 14px;background:${U.boks};border:1px solid ${U.kant};border-radius:${h2}px}
${r} .${p}e>:last-child{margin-bottom:0}
${r} .${p}v{display:block;margin:0 0 14px;padding:2px 0 2px 14px;border-left:4px solid ${U.accent};font-size:${px(19)};line-height:1.45}
${r} .${p}v cite{display:block;margin-top:4px;font-size:${px(14)};font-style:normal;color:${U.dæmp}}
${r} .${p}s{display:block;margin:0 0 10px;font-size:${px(13)};line-height:1.5;color:${U.dæmp}}
${r} .${p}fi{display:block;margin:0 0 14px;min-width:0}
${r} .${p}fi img,${r} .${p}fi video,${r} .${p}fi iframe{display:block;width:100%;height:auto;max-width:100%;border:0;border-radius:${Math.min(H,6)}px;background:${U.kant}}
${r} .${p}fi iframe,${r} .${p}fi video{aspect-ratio:16/9}
${r} .${p}fi audio{display:block;width:100%}
${r} .${p}fi figcaption{display:block;margin-top:5px;font-size:${px(13)};line-height:1.45;color:${U.dæmp}}
${r} .${p}ga{display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;margin:0 0 14px;padding-bottom:4px}
${r} .${p}ga .${p}fi{flex:0 0 auto;max-width:88%;margin:0;scroll-snap-align:start}
${r} .${p}ga .${p}fi img{width:auto;height:clamp(180px,34cqi,330px);object-fit:cover}
${r} .${p}ga figcaption{width:0;min-width:100%}
${r} .${p}ga:focus-visible{outline:3px solid ${U.tekst};outline-offset:2px}
${delt?`@container (min-width:640px){${r} .${p}j{display:grid;grid-template-columns:minmax(0,58fr) minmax(0,42fr)}${r} .${p}j>.${p}b:only-child{grid-column:1/-1}${r} .${p}b{padding:${U.pad+4}px}}`:''}
${F==='d'&&metode==='klik'?`${r} .${p}do{display:block}@container (min-width:640px){${r} .${p}do{display:grid;grid-template-columns:minmax(0,58fr) minmax(0,42fr)${iframe?';flex:1':''}}${r} .${p}do .${p}j{display:flex}}`:''}
${F==='e'&&metode==='klik'?`@container (min-width:640px){${r} .${p}do{display:grid;grid-template-columns:minmax(0,31fr) minmax(0,69fr)${iframe?';flex:1':''}}${r} .${p}r~* .${p}ti{display:block!important;border-bottom:0;border-right:1px solid ${U.kant};overflow:visible;padding:8px}${r} .${p}ti label{max-width:none}${r} .${p}ti label:not(:last-child)::after{content:'';position:absolute;left:15px;top:28px;bottom:-12px;width:2px;background:${U.kant}}}`:''}
${F==='f'?`@container (min-width:640px){${r} .${p}j{display:grid}${r} .${p}j>*{grid-area:1/1;min-width:0}${r} .${p}c{max-width:50%}${r} .${p}u~.${p}b{align-self:stretch;position:relative;z-index:1;justify-self:end;width:43%;margin:18px;padding:${U.pad}px;background:${U.bund};border:1px solid ${U.kant};border-radius:${H}px}}`:''}
${metode==='klik'?smal(r,p,U,F,iframe)+(EKSTRA[F]?bred(r,p,U,F,iframe):''):''}@container (max-width:480px){${r} .${p}c{font-size:11px}${r} .${p}m{transform:scale(1.35)}${r} text.${p}y{font-size:50px}${r} text.${p}q{font-size:44px}${r} text.${p}z{display:none}}`.replace(/\n/g,'')}

/* ---------- Fortællingen. Metode: klik, fold eller statisk ---------- */
/* Skjuler knapper, hvis CMS'et fjerner CSS-blokken. Attributten hidden kan ikke bruges: sider med Tailwind tvinger den skjult med !important i et @layer, og det slår al anden CSS */
const SK='style="display:none"';
const nytPræfiks=()=>'ks'+Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>(b%36).toString(36)).join('');
function fortælling(P,{metode,iframe=false,p=nytPræfiks()}){let S=synligeStop(P),n=S.length,h=korth(P),stat=metode==='statisk',F=P.form,U=udseendeAf(P),klik=metode==='klik';
let px=v=>Math.round(v*U.str*10)/10+'px',B0='float:none;font-style:normal;text-transform:none;letter-spacing:normal;'+(U.fam?'font-family:'+U.fam.replaceAll('"',"'")+';':'')+'color:'+U.tekst+';',STIL={o:'margin:0 0 4px;font-size:'+px(14)+';line-height:1.5;font-weight:600;color:'+U.dæmp,t:'margin:0 0 10px;font-size:'+px(26*U.rub)+';line-height:1.2;font-weight:700',x:'margin:0 0 12px;font-size:'+px(17)+';line-height:1.55',w:'margin:0 0 12px;font-size:'+px(19)+';line-height:1.45',l:'margin:0 0 12px;padding-left:24px;font-size:'+px(17)+';line-height:1.55',s:'margin:0 0 10px;font-size:'+px(13)+';line-height:1.5;color:'+U.dæmp,v:'display:block;margin:0 0 14px;padding:2px 0 2px 14px;border:0;border-left:4px solid '+U.accent+';font-size:'+px(19)+';line-height:1.45',e:'display:block;margin:0 0 12px;padding:12px 14px 2px;background:'+U.boks+';border:1px solid '+U.kant+';border-radius:7px'};
let el=(tag,k,ind)=>'<'+tag+(stat?' style="'+B0+STIL[k.at(-1)]+'"':' class="'+[...k].map(c=>p+c).join(' ')+'"')+'>'+ind+'</'+tag+'>';
let tekst=t=>rig(t,a=>el('p','x',a),l=>el('ul','l',l.map(a=>'<li>'+a+'</li>').join(''))),lille=t=>t?el('p','s',t):'';
let navnAf=s=>s.sted||s.rubrik||'Uden navn';
/* Billeder, video og lyd */
let figur=(ind,under)=>'<figure'+(stat?' style="display:block;float:none;margin:0 0 14px;padding:0"':' class="'+p+'fi"')+'>'+ind+(under?'<figcaption'+(stat?' style="'+B0+'margin:5px 0 0;font-size:'+px(13)+';line-height:1.45;color:'+U.dæmp+'"':'')+'>'+under+'</figcaption>':'')+'</figure>',ms=stat?'display:block;width:100%;height:auto;max-width:100%;margin:0;':'';
let billede=b=>{let k=billedKilde(b,P);if(!k)return'';let st=ms+(k.ekstern&&k.a?'aspect-ratio:'+k.a.toFixed(4)+';object-fit:cover;object-position:'+Math.round(b.fokus[0]*100)+'% '+Math.round(b.fokus[1]*100)+'%;':'');return figur('<img src="'+esc(k.src)+'" alt="'+(b.pynt?'':esc(b.alt))+'"'+(k.w?' width="'+k.w+'" height="'+k.h+'"':'')+' loading="lazy"'+(st?' style="'+st+'"':'')+'>',[b.tekst?linjeTekst(b.tekst):'',b.foto?'Foto: '+esc(b.foto):''].filter(Boolean).join(' '))};
let billeder=o=>{let l=o.billeder.map(billede).filter(Boolean);return l.length>1&&!stat?'<div class="'+p+'ga" tabindex="0" role="group" aria-label="'+l.length+' billeder">'+l.join('')+'</div>':l.join('')};
let medie=s=>{let v=httpsLink(s.video),a=httpsLink(s.lyd),y=v&&indlejretVideo(v),ud='';if(y)ud+=P.medie.embeds&&!iframe?figur('<iframe src="'+esc(y.src)+'" title="Video fra '+y.n+'" loading="lazy" allowfullscreen'+(stat?' style="display:block;width:100%;aspect-ratio:16/9;border:0"':'')+'></iframe>',''):el('p','x','<a href="'+esc(v)+'">Se videoen på '+y.n+'</a>');else if(v)ud+=figur('<video controls preload="metadata" playsinline src="'+esc(v)+'"'+(stat?' style="display:block;width:100%"':'')+'></video>','');if(a)ud+=figur('<audio controls preload="none" src="'+esc(a)+'"'+(stat?' style="display:block;width:100%"':'')+'></audio>','');return ud};
let note=rutenote(P),kredit=grov=>'<a href="https://www.openstreetmap.org/copyright">'+KILDE+'</a>'+(grov?', bynavne: <a href="https://www.geonames.org/">GeoNames</a>':'')+(note?'. '+note:'');
/* fast: ét kort, hvor alle markører kan klikkes (oversigtskortet) */
let kortDel=(i,fast)=>{let u,navn;if(i<0){if(!S.some(harSted))return'';u=oversigtUdsnit(P,h);navn='Kort over alle stop: '+S.map((s,j)=>mærke(P,j)+'. '+navnAf(s)).join(', ')}else{if(!harSted(S[i]))return'';u=udsnit(S[i]);navn='Kort over stop '+(i+1)+': '+navnAf(S[i])}
/* Tekstboksen dækker højre side. Derfor rykkes stedet til venstre, medmindre udsnittet er valgt i hånden */if(F==='f'&&!stat&&!(i<0?P.midte:S[i].midte)){let b=u.b*(i<0?1.55:1);u={...u,b,x:u.x+b*.215}}
let k=kortSVG(P,u,i<0?null:i,p,navn,h,klik&&EKSTRA[F]?Math.max(0,(EKSTRA[F]+(F==='a'&&U.skab==='linje'?110:0)-h)/2):0),kred=kredit(k.grov);if(stat)return k.svg.replace('display:block;width:100%;height:auto','display:block!important;width:100%!important;height:auto!important;max-width:none!important;float:none')+'<p style="'+B0+'margin:0;padding:5px 12px;font-size:12px;line-height:1.5;color:'+U.dæmp+'">'+kred+'</p>';
let hit=klik?k.pkt.filter(q=>q.i!==i&&q.x>0&&q.x<100&&q.y>50-k.hoej*KW/h*50&&q.y<50+k.hoej*KW/h*50).map(q=>'<label for="'+p+'-r'+(q.i+1)+'" class="'+p+'h'+(fast?' '+p+'h'+(q.i+1):'')+'" style="display:none;left:'+q.x.toFixed(1)+'%;top:'+q.y.toFixed(1)+'%" title="'+esc(navnAf(S[q.i]))+'">'+mærke(P,q.i)+'</label>').join(''):'';
return'<div class="'+p+'u"><div class="'+p+'k" style="--m:'+k.hoej.toFixed(3)+'"><div class="'+p+'ki">'+k.svg+hit+'</div>'+k.hjørner+'</div><small class="'+p+'c">'+kred+'</small></div>'};
let kilde=(s,k)=>U.kilde==='stop'&&k?lille('Kilde: '+linjeTekst(k)):'',kilder=()=>{if(U.kilde!=='slut')return'';let l=[P.kilde?linjeTekst(P.kilde):'',...S.filter(s=>s.kilde).map(s=>esc(navnAf(s))+': '+linjeTekst(s.kilde))].filter(Boolean);return l.length?lille('Kilder: '+l.join('. ')):''};
let intro=()=>(P.over?el('p','o',esc(P.over)):'')+(P.titel?el('h2','t',esc(P.titel)):'')+billeder(P)+(P.manchet?el('p',stat?'w':'xw',linjeTekst(P.manchet)):'')+tekst(P.tekst)+(!stat&&n&&F!=='e'?'<ol class="'+p+'l '+p+'lo">'+S.map(s=>'<li>'+esc(navnAf(s))+'</li>').join('')+'</ol>':'')+lille([P.forfatter?'Af '+esc(P.forfatter):'',datoTekst(P.dato)].filter(Boolean).join(', '))+kilde(P,P.kilde);
let stop=(s,i)=>{let tid=tidTekst(s.dato,s.tid),l=godtLink(s.link||'');return el('p','o',metode==='fold'?'Stop '+(i+1)+' af '+n:'Stop '+(i+1)+' af '+n+(s.sted?': '+esc(s.sted):''))+lille([tid,slørR(s)?'':esc(s.adresse)].filter(Boolean).join(' · '))+(slørR(s)?lille('Placeringen er sløret. Stedet ligger et sted i cirklen.'):s.praec==='omtrent'?lille('Placeringen er omtrentlig.'):'')+(s.over?el('p','o',esc(s.over)):'')+(s.rubrik?el('h3','t',esc(s.rubrik)):'')+billeder(s)+tekst(s.tekst)+medie(s)+(s.citat?el('blockquote','v','»'+linjeTekst(s.citat)+'«'+(s.citatperson?'<cite'+(stat?' style="display:block;font-size:14px;font-style:normal;color:'+U.dæmp+'"':'')+'>'+esc(s.citatperson)+'</cite>':'')):'')+(s.fakta?el('div','e',(stat?'<strong style="'+B0+'display:block;font-size:16px;margin:0 0 6px">Fakta</strong>':el('p','o','Fakta'))+tekst(s.fakta)):'')+(l?el('p','x','<a href="'+esc(l)+'">'+esc(s.linktekst||new URL(l).hostname||l)+'</a>'):'')+kilde(s,s.kilde)+(i===n-1?(P.slut?tekst(P.slut):'')+kilder():'')};
let aria='aria-label="'+esc(P.titel||'Geografisk fortælling')+'"';
if(stat){let B=x=>x?'<div style="display:block;float:none;border:0;margin:0;padding:'+U.pad+'px '+U.pad+'px 10px">'+x+'</div>':'';
return'<section '+aria+' style="display:block;padding:0;max-width:'+(iframe?'none':(U.maks||700)+'px')+';margin:'+(iframe?0:'24px auto')+';background:'+U.bund+';'+(iframe?'border:0':'border:1px solid '+U.kant+';border-radius:'+U.hjoerne+'px')+';overflow:hidden">'+B(intro())+kortDel(-1)+S.map((s,i)=>'<div style="display:block;float:none;margin:0;padding:0;border:0;border-top:1px solid '+U.kant+'">'+kortDel(i)+B(stop(s,i))+'</div>').join('')+'</section>'}
let stil='<style>'+css(p,P,metode,iframe,n)+'</style>',hoved='<section id="'+p+'" '+aria+'>'+stil;
if(metode==='fold')return hoved+'<div class="'+p+'p"><div class="'+p+'j">'+kortDel(-1)+'<div class="'+p+'b">'+intro()+'</div></div></div>'+S.map((s,i)=>'<details class="'+p+'d" name="'+p+'-d"'+(i?'':' open')+'><summary><span class="'+p+'i">'+mærke(P,i)+'</span> '+(F==='e'&&(s.dato||s.tid)?'<small>'+tidTekst(s.dato,s.tid)+'</small> ':'')+esc(navnAf(s))+'</summary><div class="'+p+'p"><div class="'+p+'j">'+(F==='d'?'':kortDel(i))+'<div class="'+p+'b">'+stop(s,i)+'</div></div></div></details>').join('')+'</section>';
let til=(i,t,k='',ti='')=>'<label for="'+p+'-r'+i+'"'+(k?' class="'+p+k+'"':'')+(ti?' title="'+esc(ti)+'"':'')+'>'+t+'</label>',numre=a=>n&&U.numre&&F!=='e'?'<div '+SK+' class="'+p+'n">'+Array.from({length:n+1},(_,i)=>til(i,'<span>'+(i?mærke(P,i-1):'Oversigt')+'</span>',i===a?'a':i<a?'fo':'',i?navnAf(S[i-1]):'')).join('')+'</div>':'';
let panel=(i,kort,ind,nav)=>'<div class="'+p+'p '+p+'p'+i+'">'+numre(i)+'<div class="'+p+'j">'+kort+'<div class="'+p+'b"><div class="'+p+'sc">'+ind+'</div>'+(nav&&U.nav?'<div '+SK+' class="'+p+'g">'+nav+'</div>':'')+'</div></div></div>';
let ps='<div class="'+p+'ps">'+panel(0,F==='d'?'':kortDel(-1),intro(),n?til(1,'Start turen','f'):'')+S.map((s,i)=>panel(i+1,F==='d'?'':kortDel(i),stop(s,i),til(i,i?'Forrige':'Oversigt')+til((i+2)%(n+1),i===n-1?'Til oversigten':'Næste','f'))).join('')+'</div>';
if(F==='d')ps='<div class="'+p+'do">'+kortDel(-1,true)+ps+'</div>';
if(F==='e')ps='<div class="'+p+'do"><div '+SK+' class="'+p+'ti">'+(n?til(0,'<b>Oversigt</b>','ti0'):'')+S.map((s,i)=>til(i+1,'<small>'+(tidTekst(s.dato,s.tid)||'Stop '+mærke(P,i))+'</small><b>'+esc(navnAf(s))+'</b>','ti'+(i+1))).join('')+'</div>'+ps+'</div>';
return hoved+Array.from({length:n+1},(_,i)=>'<input '+SK+' type="radio" name="'+p+'-v" id="'+p+'-r'+i+'" class="'+p+'r" aria-label="'+(i?'Stop '+i+': '+esc(navnAf(S[i-1])):'Oversigt')+'"'+(i?'':' checked')+'>').join('')+ps+'</section>'}
const helSide=(t,k,ramme,bund='#f7efe3')=>'<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(t||'Geografisk fortælling')+'</title>'+(ramme?'<base target="_blank">':'')+'</head><body style="margin:0;background:'+bund+'">'+k+'</body></html>';
/* Højden skifter ved 700 pixels. På smalle skærme er den aldrig højere end skærmen, når læseren klikker sig frem (h.skaerm) */
const iframeKode=(t,side,h)=>'<iframe title="'+esc(t||'Geografisk fortælling')+'" width="100%" height="'+h.smal+'" loading="lazy" style="display:block;width:100%;height:'+h.smal+'px;height:calc(clamp(0px,(100vw - 699.5px)*99999,'+h.bred+'px) + clamp(0px,(699.5px - 100vw)*99999,'+(h.skaerm?'min('+h.smal+'px,'+SKÆRM+')':h.smal+'px')+'));border:0" sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc="'+esc(side)+'"></iframe>';

/* ---------- Kontrol af den færdige kode ---------- */
function kontrol(kode,P){let ude=new Map,fejl=[],adv=[],doc=new DOMParser().parseFromString(kode,'text/html'),docs=[doc];for(let f of doc.querySelectorAll('iframe[srcdoc]'))docs.push(new DOMParser().parseFromString(f.getAttribute('srcdoc'),'text/html'));
for(let d of docs){if(d.querySelector('script'))fejl.push('Koden indeholder et script.');let ids=new Set;for(let e of d.querySelectorAll('*')){for(let a of e.attributes){if(/^on/i.test(a.name))fejl.push('Koden indeholder en event handler: '+a.name);if(/^\s*(javascript|vbscript):/i.test(a.value))fejl.push('Koden indeholder et JavaScript-link.')}if(e.id){if(ids.has(e.id))fejl.push('ID bruges to gange: '+e.id);ids.add(e.id)}
if(e.matches('link,object,embed,source,track'))fejl.push('Koden henter noget udefra: '+e.localName);if(e.matches('[src]')){let u=e.getAttribute('src'),h='';if(!/^data:image\/(jpeg|png|webp);base64,/.test(u)){try{let x=new URL(u);if(x.protocol==='https:')h=x.hostname}catch{}if(!h)fejl.push('Adressen til et medie er ugyldig.');else ude.set(h,(ude.get(h)||0)+1);if(e.localName==='iframe')adv.push('En video fra '+h+' kræver JavaScript i afspilleren og sender oplysninger om læseren dertil. CMS\'et kan også fjerne den.')}}}for(let s of d.querySelectorAll('style'))if(/@import|url\(/i.test(s.textContent))fejl.push('CSS\'en henter noget udefra.')}
if(docs.at(-1).querySelector('svg')&&!docs.at(-1).body.textContent.includes(KILDE))fejl.push('Kortkrediteringen mangler.');
for(let[h,a]of ude)adv.push(a+' medie'+(a>1?'r':'')+' hentes fra '+h+'. De skal blive liggende der.');let kb=new Blob([kode]).size/1000,bk=0;for(let d of docs)for(let m of d.querySelectorAll('img[src^="data:"]'))bk+=m.getAttribute('src').length/1000;if(bk>600)adv.push('Billederne fylder '+Math.round(bk)+' kB af koden. Vælg mindre billeder under Medier, hvis CMS\'et ikke tager imod den.');if(kb-bk>150)adv.push('Kort og tekst fylder mere end 150 kB. Zoom ind på de stop, der viser et stort område, eller slå mindre stednavne fra.');
return{fejl:[...new Set(fejl)],adv:[...new Set(adv)],kb,bk,ude:ude.size,tegn:kode.length}}
function mangler(P){let fejl=[],adv=[],S=P.stop.filter(s=>!s.skjult),før={};if(!P.titel.trim())fejl.push({t:'Fortællingen mangler en rubrik.',i:-1});if(!S.length)fejl.push({t:'Der er ingen synlige stop.',i:-1});
S.forEach((s,j)=>{let i=P.stop.indexOf(s),n='Stop '+(j+1)+(s.sted?' ('+s.sted+')':'');if(!harSted(s))fejl.push({t:n+' mangler en placering på kortet.',i});else{let k=s.lat.toFixed(5)+','+s.lon.toFixed(5);if(k in før)adv.push({t:n+' ligger præcis samme sted som stop '+(før[k]+1)+'.',i});før[k]??=j;if(!detaljeret(...xy(s))&&!kommuneDetalje(s))adv.push({t:n+' ligger uden for det detaljerede kort. Her vises kun omrids.',i})}
if(!s.rubrik.trim())adv.push({t:n+' mangler en rubrik.',i});if(!s.tekst.trim()&&!s.fakta.trim()&&!s.citat.trim())adv.push({t:n+' har ingen tekst.',i});if(slørR(s)&&harSted(s)){let alt=fold([s.sted,s.over,s.rubrik,s.tekst,s.fakta,s.citat,s.kilde,s.linktekst,s.link,P.titel,P.over,P.manchet,P.tekst,P.slut].join(' ')),a=fold((s.adresse||'').split(',')[0].trim()),vej=a.replace(/\s+\d+\s*[a-z]?$/,'');if(a&&(alt.includes(a)||vej.length>4&&alt.includes(vej)))fejl.push({t:n+' er sløret, men vejen eller adressen står i teksten.',i});for(let o of S)if(o!==s&&harSted(o)&&!slørR(o)&&Math.hypot(xy(o)[0]-xy(s)[0],xy(o)[1]-xy(s)[1])<150)fejl.push({t:n+' er sløret, men stop '+(S.indexOf(o)+1)+' viser næsten samme sted præcist.',i});for(let t of P.tegn)if(tegnPunkter(t).some(q=>Math.hypot(q[0]-xy(s)[0],q[1]-xy(s)[1])<150)||t.t==='cirkel'&&t.l[0]&&Math.hypot(PROJ.frem(t.l[0])[0]-xy(s)[0],PROJ.frem(t.l[0])[1]-xy(s)[1])<150)fejl.push({t:n+' er sløret, men en tegning peger på det præcise sted.',i});for(let o of[s,S[j+1]])if(o&&o.bane.some(q=>Math.hypot(PROJ.frem(q)[0]-xy(s)[0],PROJ.frem(q)[1]-xy(s)[1])<150)&&(o.vej||P.rute.type)==='manuel')fejl.push({t:n+' er sløret, men den tegnede rute går forbi det præcise sted.',i})}
if(s.link.trim()&&!godtLink(s.link))fejl.push({t:n+' har et ugyldigt link.',i});if(s.citat.trim()&&!s.citatperson.trim())adv.push({t:n+' har et citat uden person.',i})});let U=udseendeAf(P),bn=(o,i,n)=>o.billeder.forEach((b,j)=>{let x=n+', billede '+(j+1);if(!b.medie&&!httpsLink(b.url))fejl.push({t:x+' har ingen gyldig adresse.',i,m:1});else if(b.medie&&!MEDIE.has(b.medie))fejl.push({t:x+' mangler i browseren. Hent billedet igen.',i,m:1});if(!b.foto.trim())adv.push({t:x+' mangler fotograf.',i,m:1});if(!b.alt.trim()&&!b.pynt)adv.push({t:x+' mangler en alternativ tekst til blinde og svagtseende.',i,m:1});let k=b.medie&&FÆRDIG.get(færdigNøgle(b,P));if(k&&kbAf(k.d)>350)adv.push({t:x+' fylder '+kbAf(k.d)+' kB.',i,m:1})});bn(P,-1,'Introduktionen');S.forEach((s,j)=>{let i=P.stop.indexOf(s),n='Stop '+(j+1);bn(s,i,n);for(let k of['video','lyd'])if(s[k].trim()&&!httpsLink(s[k]))fejl.push({t:n+' har en ugyldig adresse til '+k+'. Den skal begynde med https://.',i,m:1})});
if(P.medie.mode==='ekstern'&&alleBilleder(P).some(b=>b.medie)&&!httpsLink(P.medie.mappe))fejl.push({t:'Billederne skal ligge uden for koden, men adressen på mappen mangler. De lægges i koden indtil da.',i:-1,m:1});
if(kontrast(U.tekst,U.bund)<4.5||kontrast(U.tekst,U.boks)<4.5)fejl.push({t:'Teksten har for lav kontrast til baggrunden.',i:-1,u:1});for(let[a,b,n]of[[U.knap,U.bund,'Knapfarven'],...(U.numre&&P.form!=='e'?[[U.accent,U.skab==='bjaelke'?U.bar:U.skab==='felt'?U.boks:U.bund,'Accentfarven i rækken med numre']]:[])])if(kontrast(a,b)<1.5)adv.push({t:n+' er svær at skelne fra baggrunden.',i:-1,u:1});if(P.form!=='c'&&P.metode==='klik'&&!U.nav&&!U.numre&&P.form!=='e')fejl.push({t:'Både numre og Forrige/Næste er slået fra. Så kan læseren kun bruge markørerne på kortet.',i:-1,u:1});
if(P.form==='e'){let t=S.map(s=>s.dato+(s.tid?'T'+s.tid:''));if(S.some(s=>!s.dato&&!s.tid))adv.push({t:'Tidslinjen har stop uden dato og klokkeslæt.',i:P.stop.indexOf(S.find(s=>!s.dato&&!s.tid))});t.forEach((x,j)=>{if(j&&x&&t[j-1]&&S[j].dato&&S[j-1].dato&&x<t[j-1].slice(0,x.length))adv.push({t:'Stop '+(j+1)+' ligger før stop '+j+' i tid.',i:P.stop.indexOf(S[j])})})}
for(let b of ben(P))if(b.fejl)fejl.push({t:'Vejen til stop '+(b.i+1)+' mangler. '+b.fejl,i:P.stop.indexOf(b.s)});for(let t of P.tegn)if(t.ved&&!S.some(s=>s.id===t.ved))adv.push({t:'En tegning er knyttet til et stop, der er skjult eller slettet.'});return{fejl,adv}}
/* Punkter på vandet tæt på de fem kommuner er også dækket */
const kommuneDetalje=s=>{let[x,y]=xy(s);return[[3e3,0],[-3e3,0],[0,3e3],[0,-3e3]].some(([a,b])=>detaljeret(x+a,y+b))};
