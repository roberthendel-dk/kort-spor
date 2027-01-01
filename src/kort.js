/* KORTSPOR: kortmotor. Projektion, kortformat, søgning og adresser er hentet fra Kort-værksted (maptool) og skal holdes ens med det. */
'use strict';
const esc=t=>String(t??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
const KILDE='© OpenStreetMap-bidragydere';
let D=null,DM=null,ADR=null,area=null,BYER=[];
const SJÆLLAND=['Slagelse','Sorø','Næstved','Faxe','Vordingborg','Stevns','Greve','Holbæk','Kalundborg','Køge','Lejre','Odsherred','Ringsted','Roskilde','Solrød','Helsingør','Gribskov','Halsnæs','Hillerød','København'];
/* ---------- Projektion: lokal transversal Mercator (GRS80, midtermeridian 11,75° Ø, 55,2° N).
   Samme definition som PROJ i tools/kortformat.py. Længdegrad/breddegrad ind, meter ud. ---------- */
const PROJ=(()=>{
const f=1/298.257222101,n=f/(2-f),e=Math.sqrt(f*(2-f)),R=Math.PI/180,L0=11.75*R,A=6378137/(1+n)*(1+n*n/4+n**4/64);
const a=[n/2-2/3*n*n+5/16*n**3,13/48*n*n-3/5*n**3,61/240*n**3],b=[n/2-2/3*n*n+37/96*n**3,n*n/48+n**3/15,17/480*n**3],d=[2*n-2/3*n*n-2*n**3,7/3*n*n-8/5*n**3,56/15*n**3];
const ren=(lon,lat)=>{let s=Math.sin(lat*R),t=Math.sinh(Math.atanh(s)-e*Math.atanh(e*s)),l=lon*R-L0,x=Math.atan2(t,Math.cos(l)),y=Math.atanh(Math.sin(l)/Math.hypot(1,t)),X=x,Y=y;
a.forEach((k,i)=>{let j=2*i+2;X+=k*Math.sin(j*x)*Math.cosh(j*y);Y+=k*Math.cos(j*x)*Math.sinh(j*y)});return[A*Y,A*X]};
const N0=ren(11.75,55.2)[1];
return{frem([lon,lat]){let[x,y]=ren(lon,lat);return[x,y-N0]},
tilbage([E,N]){let X=(N+N0)/A,Y=E/A,x=X,y=Y;b.forEach((k,i)=>{let j=2*i+2;x-=k*Math.sin(j*X)*Math.cosh(j*Y);y-=k*Math.cos(j*X)*Math.sinh(j*Y)});
let c=Math.asin(Math.sin(x)/Math.cosh(y)),l=c;d.forEach((k,i)=>l+=k*Math.sin((2*i+2)*c));
return[+((L0+Math.atan2(Math.sinh(y),Math.cos(x)))/R).toFixed(6),+(l/R).toFixed(6)]}}})();

/* ---------- Kortformatet KV1. Beskrevet i tools/kortformat.py ---------- */
const strøm=(b,T)=>new Response(new Blob([b]).stream().pipeThrough(T)).arrayBuffer().then(x=>new Uint8Array(x));
const uz=n=>n>>>1^-(n&1),zz=n=>n<0?-2*n-1:2*n;
function tal(b){let u=new Uint32Array(b.length),k=0,n=0,s=0;for(let c of b){n|=(c&127)<<s;if(c>127)s+=7;else{u[k++]=n;n=s=0}}return u.subarray(0,k)}
function varint(a){let u=[];for(let n of a){while(n>127){u.push(n&127|128);n>>>=7}u.push(n)}return Uint8Array.from(u)}
async function pakUd(t){
let b=await strøm(Uint8Array.from(atob(t),c=>c.charCodeAt(0)),new DecompressionStream('gzip')),i=0,et=()=>{let n=0,s=0,c;do{c=b[i++];n|=(c&127)<<s;s+=7}while(c>127);return n},st=[],q=et();
while(q--){let n=et();st.push(b.subarray(i,i+n));i+=n}return st}
async function pakInd(st){let b=await strøm(new Blob([varint([st.length]),...st.flatMap(x=>[varint([x.length]),x])]),new CompressionStream('gzip')),t='';for(let i=0;i<b.length;i+=8192)t+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(t)}
async function afkod(t){let st=await pakUd(t),td=new TextDecoder(),D={meta:JSON.parse(td.decode(st[0])),navne:td.decode(st[1]).split('\n')},{o:[ox,oy],e}=D.meta;
let punkter=(ant,X,Y)=>{let k=0,p=0,x=0,y=0,sum=0;for(let n of ant)sum+=n;let xy=new Float64Array(2*sum),fra=new Uint32Array(ant.length+1),box=new Float32Array(4*ant.length);
ant.forEach((n,r)=>{fra[r]=p;let sx,sy,a=1/0,c=1/0,d=-1/0,f=-1/0;for(let j=0;j<n;j++,k++,p++){x+=uz(X[k]);y+=uz(Y[k]);if(!j){sx=x;sy=y}let u=xy[2*p]=x*e+ox,v=xy[2*p+1]=y*e+oy;if(u<a)a=u;if(u>d)d=u;if(v<c)c=v;if(v>f)f=v}
box.set([a-1,c-1,d+1,f+1],4*r);x=sx;y=sy});fra[ant.length]=p;return{xy,fra,box,n:ant.length}};
let g=tal(st[2]),G=g.length/3;D.grupper=Array.from({length:G},(_,j)=>[g[j],g[G+j],g[2*G+j]]);
let s=tal(st[3]),S=s.length/6;D.steder=Array.from({length:S},(_,j)=>({n:D.navne[s[j]],t:s[S+j],r:s[2*S+j],k:s[3*S+j],x:s[4*S+j]*e+ox,y:s[5*S+j]*e+oy,i:s[j]}));
let l=tal(st[4]),L=l.length/4;D.kl=l.subarray(0,L);D.nr=l.subarray(2*L,3*L);D.gr=new Uint32Array(L);for(let j=0,v=0;j<L;j++)D.gr[j]=v+=uz(l[L+j]);
D.L=punkter(Array.from(l.subarray(3*L)),tal(st[5]),tal(st[6]));
let v=tal(st[7]),ant=[];D.flader=[];for(let j=0;j<v.length;){let[k,w,n]=v.subarray(j,j+3);D.flader.push({k,w,r:ant.length,n});for(let m=0;m<n;m++)ant.push(v[j+3+m]);j+=3+n}
D.R=punkter(ant,tal(st[8]),tal(st[9]));
D.G=D.grupper.map(()=>[]);D.gr.forEach((x,j)=>x&&D.G[x-1].push(j));
return D}
const VIS=[999,999,999,999,46,21,15,6,8,5,999,30,40,21,999];
function forenkl(p,tol){let n=p.length/2;if(n<3)return p;let keep=new Uint8Array(n),st=[0,n-1];keep[0]=keep[n-1]=1;
while(st.length){let b=st.pop(),a=st.pop(),ax=p[2*a],ay=p[2*a+1],dx=p[2*b]-ax,dy=p[2*b+1]-ay,q=dx*dx+dy*dy,m=tol*tol,k=0;
for(let i=a+1;i<b;i++){let ex=p[2*i]-ax,ey=p[2*i+1]-ay,t=q?clamp((ex*dx+ey*dy)/q,0,1):0,f=(ex-t*dx)**2+(ey-t*dy)**2;if(f>m){m=f;k=i}}
if(k){keep[k]=1;st.push(a,k,k,b)}}
let u=[];for(let i=0;i<n;i++)if(keep[i])u.push(p[2*i],p[2*i+1]);return u}
function klip(p,c){for(let e=0;e<4&&p.length;e++){let u=[],i=e&1,g=c[e],ind=e<2?v=>v>=g:v=>v<=g,n=p.length;
for(let j=0,k=n-2;j<n;k=j,j+=2){let a=p[k+i],b=p[j+i],A=ind(a),B=ind(b);if(A!==B){let t=(g-a)/(b-a);u.push(p[k]+(p[j]-p[k])*t,p[k+1]+(p[j+1]-p[k+1])*t)}if(B)u.push(p[j],p[j+1])}p=u}return p}
const rammer=(b,i,m)=>b[4*i]<=m[2]&&b[4*i+2]>=m[0]&&b[4*i+1]<=m[3]&&b[4*i+3]>=m[1];
function iFlade(P,f,x,y){let ind=false,xy=P.xy;for(let r=f.r;r<f.r+f.n;r++)for(let a=P.fra[r],e=P.fra[r+1],j=a,k=e-1;j<e;k=j++){let yi=xy[2*j+1],yj=xy[2*k+1];if(yi>y!==yj>y&&x<(xy[2*k]-xy[2*j])*(y-yi)/(yj-yi)+xy[2*j])ind=!ind}return ind}
const paaLand=(x,y)=>D.flader.some(f=>f.k===0&&rammer(D.R.box,f.r,[x,y,x,y])&&iFlade(D.R,f,x,y));
function kommuneVed(x,y){for(let f of D.flader)if(f.k===4&&rammer(D.R.box,f.r,[x,y,x,y])){let ind=false,xy=D.R.xy;for(let r=f.r;r<f.r+f.n;r++)for(let a=D.R.fra[r],e=D.R.fra[r+1],j=a,k=e-1;j<e;k=j++){let yi=xy[2*j+1],yj=xy[2*k+1];if(yi>y!==yj>y&&x<(xy[2*k]-xy[2*j])*(y-yi)/(yj-yi)+xy[2*j])ind=!ind}if(ind)return f.w}return 0}
function kommuneNavn(x,y){let k=kommuneVed(x,y);if(k)return D.meta.kommuner[k];/* kystlinjen kendes kun inden for D */if(x>=area[0]&&x<=area[2]&&y>=area[1]&&y<=area[3]&&!paaLand(x,y))return'';for(let f of DM.flader)if(f.k===4&&rammer(DM.R.box,f.r,[x,y,x,y])&&iFlade(DM.R,f,x,y))return DM.meta.kommuner[f.w];return''}
const vejnavn=g=>D.navne[D.grupper[g][0]];
const hvor=g=>{let[,p,k]=D.grupper[g],a=p?D.steder[p-1].n:'',b=D.meta.kommuner[k];return[a,b?b+' Kommune':'uden for de fem kommuner'].filter(Boolean).join(', ')};
function afstand(i,x,y,best=1/0){let{xy,fra}=D.L,q;for(let j=fra[i];j<fra[i+1]-1;j++){let ax=xy[2*j],ay=xy[2*j+1],dx=xy[2*j+2]-ax,dy=xy[2*j+3]-ay,t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1),px=ax+t*dx,py=ay+t*dy,d=Math.hypot(px-x,py-y);if(d<best){best=d;q=[px,py]}}return[best,q]}
/* ---------- Søgning, offline og uden hensyn til store bogstaver og æ/ae, ø/oe/o, å/aa/a ---------- */
const fold=t=>t.toLowerCase().replaceAll('æ','ae').replaceAll('ø','o').replaceAll('oe','o').replaceAll('å','a').replaceAll('aa','a').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
let indeks=null;
function byg(){indeks=[];D.steder.forEach((p,i)=>indeks.push({t:'sted',n:p.n,f:fold(p.n),i,v:[9,8,6,3,5,7,2,1][p.t]+p.r/99,h:[['By','By','By','Landsby','Bydel','Ø','Farvand eller sø','Station'][p.t],p.k?D.meta.kommuner[p.k]+' Kommune':''].filter(Boolean).join(' · ')}));
D.grupper.forEach((g,i)=>{if(g[1]&&D.G[i].length)indeks.push({t:'vej',n:D.navne[g[0]],f:fold(D.navne[g[0]]),i,v:g[2]?4:1,h:hvor(i)})});}
function midt(g){let b=[1/0,1/0,-1/0,-1/0],l=0,q;for(let i of D.G[g]){let e=D.L.box.subarray(4*i,4*i+4);b=[Math.min(b[0],e[0]),Math.min(b[1],e[1]),Math.max(b[2],e[2]),Math.max(b[3],e[3])];let n=D.L.fra[i+1]-D.L.fra[i];if(n>l){l=n;let j=D.L.fra[i]+(n>>1);q=[D.L.xy[2*j],D.L.xy[2*j+1]]}}return{b,q}}
function nabo(g){let{q}=midt(g),best=600,n='';D.kl.forEach((k,i)=>{let h=D.gr[i]-1;if(k>6||h<0||vejnavn(h)===vejnavn(g)||!rammer(D.L.box,i,[q[0]-best,q[1]-best,q[0]+best,q[1]+best]))return;let[d]=afstand(i,...q,best);if(d<best){best=d;n=vejnavn(h)}});return n}
/* Returnerer {træf:[{n,h,x,y,bredde,adresse}],besk,antal}. bredde er et passende udsnit i meter */
function søg(q){q=q.trim();let f=fold(q);if(!f)return{træf:[],besk:'',antal:0};
let særlig=koordinat(q)||adresseSøg(q),pkt=x=>({n:x.n,h:x.h,x:x.x,y:x.y,bredde:2000,adresse:x.h.startsWith('Adresse')?x.n+', '+x.h.slice(10):'',koord:!x.h.startsWith('Adresse')});
if(særlig&&(særlig.besk||særlig.ud.length)){let l=(særlig.ud||[]);if(!særlig.besk||!særlig.vej)return{træf:l.slice(0,40).map(pkt),besk:særlig.besk||'',antal:l.length};f=fold(særlig.vej)}
if(!indeks){byg();for(let b of BYER)if(!detaljeret(b.x,b.y)&&!D.steder.some(s=>s.n===b.n&&s.t<3&&Math.hypot(s.x-b.x,s.y-b.y)<4000)){let k=kommuneNavn(b.x,b.y);indeks.push({t:'by',n:b.n,f:fold(b.n),b,v:b.p>20000?9:b.p>3000?7:4,h:'By · '+(k?k+' Kommune':'Danmark')})}}let ord=f.split(/[\s,]+/).filter(Boolean),alle=[];
for(let x of indeks){let r=x.f===f?100:x.f.startsWith(f)?60:x.f.includes(f)?20:0;if(!r&&ord.length>1){x.fh??=fold(x.n+' '+x.h);if(ord.every(o=>x.fh.includes(o)))r=x.f.startsWith(ord[0])?50:10}if(r)alle.push([r+x.v+(x.n.toLowerCase()===q.toLowerCase()?5:0),x])}
alle.sort((a,b)=>b[0]-a[0]||a[1].n.localeCompare(b[1].n,'da')||a[1].h.localeCompare(b[1].h,'da'));let t=alle.slice(0,40).map(a=>({...a[1]})),set={};
t.forEach(x=>{(set[x.t+x.n+x.h]??=[]).push(x)});for(let v of Object.values(set))if(v.length>1&&v[0].t==='vej')for(let x of v){let n=nabo(x.i);if(n)x.h+=' · ved '+n}
return{træf:t.map(x=>{if(x.t==='vej'){let{q}=midt(x.i);return{n:x.n,h:'Vej · '+x.h,x:q[0],y:q[1],bredde:2500,adresse:x.n}}if(x.t==='by')return{n:x.n,h:x.h,x:x.b.x,y:x.b.y,bredde:16000,adresse:''};let p=D.steder[x.i],l=Math.sqrt(2**p.r*1e4);return{n:x.n,h:x.h,x:p.x,y:p.y,bredde:[7000,6000,3600,2400,3600,clamp(l*2.6,2500,60000),clamp(l*2.6,2500,60000),2000][p.t],adresse:''}}),besk:særlig?.besk||'',antal:alle.length}}
async function hentAdresser(t){let st=await pakUd(t),m=JSON.parse(new TextDecoder().decode(st[0]));if(m.g!==D.grupper.length)return null;
let[v,n,b,x,y]=st.slice(1).map(tal),A={bog:m.bog,ekstra:m.ekstra,veje:new Map,n,b,x:new Float64Array(n.length),y:new Float64Array(n.length)},[ox,oy]=D.meta.o;
for(let i=0,g=0,p=0;i<v.length;i+=2){g+=v[i];let til=p+v[i+1];A.veje.set(g,[p,til]);for(let h=0,q=0,w=0;p<til;p++){h+=n[p];n[p]=h;q+=uz(x[p]);w+=uz(y[p]);A.x[p]=q+ox;A.y[p]=w+oy}}return A}
const adrVej=g=>{let k=g-1-D.grupper.length;if(k<0)return[vejnavn(g-1),hvor(g-1)];let[n,p,b]=ADR.ekstra[k];return[n,[p?D.steder[p-1].n:'',b?D.meta.kommuner[b]+' Kommune':''].filter(Boolean).join(', ')]};
function adresseSøg(q){let m=q.match(/^(.*?[a-zæøåé.)])\s+(\d{1,4})\s*([a-zæøå])?(?=$|[\s,])[\s,]*(.*)$/i);if(!m||!ADR||/^(rute|vej)$/i.test(m[1]))return null;
let vej=fold(m[1].trim()),nr=+m[2],bo=(m[3]||'').toUpperCase(),by=fold(m[4].replace(/\b\d{4}\b/g,'')).split(/[\s,]+/).filter(Boolean),ud=[],kendt=false;
ADR.fold??=new Map([...ADR.veje.keys()].map(g=>{let[n,h]=adrVej(g);return[g,[fold(n),fold(h),n,h]]}));
for(let[g,[fn,fh,n,h]]of ADR.fold){if(!fn.startsWith(vej)||!by.every(o=>fh.includes(o)))continue;let hel=fn===vej;kendt||=hel;let[a,z]=ADR.veje.get(g),t=[];for(let i=a;i<z;i++)if(ADR.n[i]===nr)t.push(i);
let præcis=t.filter(i=>ADR.bog[ADR.b[i]]===bo);if(præcis.length)t=præcis;else if(bo)t=[];
let set=new Set;for(let i of t){let nn=n+' '+nr+ADR.bog[ADR.b[i]];if(set.has(nn))continue;set.add(nn);ud.push({t:'punkt',n:nn,h:'Adresse · '+h,x:ADR.x[i],y:ADR.y[i],r:hel?0:1})}}
ud.sort((a,b)=>a.r-b.r||a.n.localeCompare(b.n,'da',{numeric:true})||a.h.localeCompare(b.h,'da'));
return{ud,vej:m[1].trim(),besk:kendt&&!ud.length?m[1].trim()+' '+nr+bo+' findes ikke i kortdata. Vælg vejen, og klik selv på stedet.':''}}
function koordinat(q){let t=q.trim(),url=/^(https?:\/\/|www\.|maps\.|goo\.gl)/i.test(t),par=(a,b)=>{a=+a;b=+b;return a<20&&b>50?[a,b]:[b,a]},midt=false,p=null,m;
if(url){try{t=decodeURIComponent(t)}catch{}t=t.replaceAll('+',' ');
if(m=t.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/))p=par(m[1],m[2]);else if(m=t.match(/[?&](?:q|query|ll|destination|daddr)=(?:loc:)?\s*(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)/))p=par(m[1],m[2])}
if(!p&&(m=t.match(/(\d{1,2})\s*°\s*(\d{1,2})\s*['′’]\s*(\d+(?:[.,]\d+)?)\s*(?:"|″|”|'')?\s*N[\s,]*(\d{1,2})\s*°\s*(\d{1,2})\s*['′’]\s*(\d+(?:[.,]\d+)?)\s*(?:"|″|”|'')?\s*[EØO]/i))){let g=(a,b,c)=>+a+b/60+c.replace(',','.')/3600;p=[g(m[4],m[5],m[6]),g(m[1],m[2],m[3])]}
if(!p&&url&&(m=t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/))){p=par(m[1],m[2]);midt=true}
if(!p&&!url&&(m=t.replace(/[°()]|[NEØ](?=[\s,]|$)/gi,'').trim().match(/^(\d{1,2})[.,](\d+)\s*[,;\s]\s*(\d{1,2})[.,](\d+)$/)))p=par(m[1]+'.'+m[2],m[3]+'.'+m[4]);
if(!p)return url?{besk:'Linket indeholder ingen koordinater, og korte Google-links kan ikke læses uden internet. Højreklik på stedet i Google Maps, og klik på tallene øverst i menuen. Så er de kopieret.'}:null;
let[x,y]=PROJ.frem(p);if(!(x>=area[0]&&x<=area[2]&&y>=area[1]&&y<=area[3]))return iDanmark(x,y)?{ud:[{t:'punkt',n:p[1].toFixed(5)+', '+p[0].toFixed(5),h:'Koordinat · '+(kommuneNavn(x,y)?kommuneNavn(x,y)+' Kommune':'på vandet eller uden for Danmark'),x,y}]}:{besk:'Koordinatet ligger uden for Danmark. Kontrollér, at bredde- og længdegrad ikke er byttet om.'};
let k=kommuneVed(x,y);return{ud:[{t:'punkt',n:p[1].toFixed(5)+', '+p[0].toFixed(5),h:(midt?'Midten af Google-kortet':'Koordinat')+' · '+(k?D.meta.kommuner[k]+' Kommune':'uden for de fem kommuner'),x,y}]}}
const iDanmark=(x,y)=>{let[lo,la]=PROJ.tilbage([x,y]);return lo>7.5&&lo<15.5&&la>54.4&&la<58};
/* Er stedet dækket af det detaljerede kort? */
const detaljeret=(x,y)=>kommuneVed(x,y)>0;
async function hentKort(){if(!window.DecompressionStream)throw Error('gammel');let t=i=>document.getElementById(i).textContent.trim();
D=await afkod(t('kortdata'));DM=await afkod(t('minidata'));ADR=await hentAdresser(t('adresser'));BYER=JSON.parse(t('byer')).map(([n,la,lo,p])=>{let[x,y]=PROJ.frem([lo,la]);return{n,x,y,p}});let{o,wh}=D.meta;area=[o[0],o[1],o[0]+wh[0],o[1]+wh[1]]}
/* Udstrækning af navngivne kommuner som [x,y,bredde] i meter */
function udstræk(navne){let b=[1/0,1/0,-1/0,-1/0];for(let f of DM.flader)if(f.k===4&&(!navne||navne.includes(DM.meta.kommuner[f.w]))){let e=DM.R.box.subarray(4*f.r,4*f.r+4);b=[Math.min(b[0],e[0]),Math.min(b[1],e[1]),Math.max(b[2],e[2]),Math.max(b[3],e[3])]}
return[(b[0]+b[2])/2,(b[1]+b[3])/2,Math.max(b[2]-b[0],(b[3]-b[1])*1.28)*1.08]}
