/* KORTSPOR: ruter langs veje og skinner i kortdata. Alt regnes ud i browseren.
   Kortdata har ikke ensretning, svingforbud eller færdselsregler. Derfor er en rute et forslag og ikke en kørselsvejledning. */
const RUTE={ingen:'Ingen forbindelse',lige:'Lige linje',bue:'Buet linje',bil:'Ad vej, bil',cykel:'Ad vej, cykel',gang:'Ad vej, gang',tog:'Langs jernbanen',manuel:'Tegnet rute'};
/* Fart pr. vejklasse. Klasser uden fart må ikke bruges */
const FART={bil:{0:110,1:90,2:75,3:68,4:60,5:48,6:33,7:18,12:60,13:50},cykel:{2:13,3:15,4:17,5:18,6:18,7:17,8:12,9:17,13:12},gang:{2:4.6,3:4.8,4:5,5:5,6:5,7:5,8:5,9:5,13:4.5},tog:{10:100}};
const NETTE={};
function net(t){let g=t==='tog'?'tog':'vej';if(NETTE[g])return NETTE[g];let id=new Map,X=[],Y=[],A=[],B=[],K=[],{xy,fra}=D.L;
let ny=(x,y)=>{let k=Math.round((x+6e4)*2)*1048576+Math.round((y+6e4)*2),i=id.get(k);if(i===undefined){id.set(k,i=X.length);X.push(x);Y.push(y)}return i};
D.kl.forEach((k,i)=>{if(g==='tog'?k!==10||D.navne[D.nr[i]]==='S-bane':k===10||k===11||k===14)return;let f=ny(xy[2*fra[i]],xy[2*fra[i]+1]);for(let j=fra[i]+1;j<fra[i+1];j++){let n;if(g==='tog'){let ax=X[f],ay=Y[f],bx=xy[2*j],by=xy[2*j+1],m=Math.max(1,Math.ceil(Math.hypot(bx-ax,by-ay)/40));for(let q=1;q<m;q++){n=ny(ax+(bx-ax)*q/m,ay+(by-ay)*q/m);if(n!==f){A.push(f);B.push(n);K.push(k)}f=n}}n=ny(xy[2*j],xy[2*j+1]);if(n!==f){A.push(f);B.push(n);K.push(k)}f=n}});
/* Sporskifter findes ikke i kortdata. Derfor må ruten skifte mellem spor, der ligger helt tæt */
if(g==='tog'){let G=new Map,c=v=>Math.floor(v/45);X.forEach((x,i)=>{let k=c(x)+','+c(Y[i]);(G.get(k)||G.set(k,[]).get(k)).push(i)});X.forEach((x,i)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(let j of G.get(c(x)+a+','+(c(Y[i])+b))||[])if(j>i&&Math.hypot(X[j]-x,Y[j]-Y[i])<45){A.push(i);B.push(j);K.push(-1)}})}
let n=X.length,start=new Uint32Array(n+1);for(let i=0;i<A.length;i++){start[A[i]+1]++;start[B[i]+1]++}for(let i=0;i<n;i++)start[i+1]+=start[i];let pos=start.slice(),til=new Uint32Array(2*A.length),kl=new Int8Array(2*A.length);
for(let i=0;i<A.length;i++){til[pos[A[i]]]=B[i];kl[pos[A[i]]++]=K[i];til[pos[B[i]]]=A[i];kl[pos[B[i]]++]=K[i]}
return NETTE[g]={X,Y,A,B,K,start,til,kl}}
/* Nærmeste sted på nettet, højst maks meter væk */
function nærNet(N,fart,x,y,maks){let b=maks,r=null;for(let i=0;i<N.A.length;i++){if(!fart[N.K[i]])continue;let a=N.A[i],c=N.B[i],ax=N.X[a],ay=N.Y[a],dx=N.X[c]-ax,dy=N.Y[c]-ay;if(Math.min(ax,ax+dx)-b>x||Math.max(ax,ax+dx)+b<x||Math.min(ay,ay+dy)-b>y||Math.max(ay,ay+dy)+b<y)continue;let t=clamp(((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1),0,1),d=Math.hypot(ax+t*dx-x,ay+t*dy-y);if(d<b){b=d;r={a,c,k:N.K[i],x:ax+t*dx,y:ay+t*dy}}}return r}
const ruteHusk=new Map;
function beregnRute(t,p,q){let nøgle=t+p.concat(q).map(Math.round).join();if(ruteHusk.has(nøgle))return ruteHusk.get(nøgle);let r=regn(t,p,q);if(ruteHusk.size>300)ruteHusk.clear();ruteHusk.set(nøgle,r);return r}
function regn(t,p,q){let tog=t==='tog',net_=tog?'jernbane':'vej';
for(let s of[p,q])if(!tog&&!detaljeret(...s)&&![[3e3,0],[-3e3,0],[0,3e3],[0,-3e3]].some(([a,b])=>detaljeret(s[0]+a,s[1]+b)))return{fejl:'Ruten kan kun beregnes i Slagelse, Sorø, Næstved, Faxe og Vordingborg kommuner.'};
let N=net(t),F=FART[t],maks=tog?1500:600,a=nærNet(N,F,...p,maks),b=nærNet(N,F,...q,maks);if(!a||!b)return{fejl:'Der er ingen '+net_+' inden for '+(tog?'1,5 km':'600 meter')+' af '+(a?'dette stop':'det forrige stop')+'.'};
let n=N.X.length,d=new Float64Array(n).fill(1/0),f=new Int32Array(n).fill(-1),top=Math.max(...Object.values(F)),h=[],hv=[],est=i=>Math.hypot(N.X[i]-b.x,N.Y[i]-b.y)/top;
let ind=(i,w)=>{let j=h.length;h.push(i);hv.push(w);while(j&&hv[(j-1)>>1]>w){h[j]=h[(j-1)>>1];hv[j]=hv[(j-1)>>1];j=(j-1)>>1}h[j]=i;hv[j]=w},ud=()=>{let r=h[0],l=h.pop(),w=hv.pop(),m=h.length;if(m){let i=0;for(;;){let j=2*i+1;if(j>=m)break;if(j+1<m&&hv[j+1]<hv[j])j++;if(hv[j]>=w)break;h[i]=h[j];hv[i]=hv[j];i=j}h[i]=l;hv[i]=w}return r};
if(a.a===b.a&&a.c===b.c)return{p:[a.x,a.y,b.x,b.y],km:Math.hypot(a.x-b.x,a.y-b.y)/1000};
for(let i of[a.a,a.c]){let w=Math.hypot(N.X[i]-a.x,N.Y[i]-a.y)/F[a.k];if(w<d[i]){d[i]=w;ind(i,w+est(i))}}
let mål=new Map([b.a,b.c].map(i=>[i,Math.hypot(N.X[i]-b.x,N.Y[i]-b.y)/F[b.k]])),bedst=1/0,slut=-1,lukket=new Uint8Array(n);
while(h.length){if(hv[0]>=bedst)break;let i=ud();if(lukket[i])continue;lukket[i]=1;if(mål.has(i)&&d[i]+mål.get(i)<bedst){bedst=d[i]+mål.get(i);slut=i}
for(let e=N.start[i];e<N.start[i+1];e++){let k=N.kl[e],v=k<0?.5:F[k];if(!v)continue;let j=N.til[e],l=Math.hypot(N.X[i]-N.X[j],N.Y[i]-N.Y[j]),w=d[i]+(k<0?(l+300)/top:l/v);if(w<d[j]){d[j]=w;f[j]=i;ind(j,w+est(j))}}}
if(slut<0)return{fejl:'Der er ingen sammenhængende '+net_+' mellem de to stop i kortdata.'};
let l=[];for(let i=slut;i>=0;i=f[i])l.push(i);l.reverse();let u=[a.x,a.y];for(let i of l)u.push(N.X[i],N.Y[i]);u.push(b.x,b.y);return{p:u,km:længde(u)/1000}}
/* Strækningerne mellem fortællingens synlige stop. Et stop kan have sin egen type, ellers gælder den fælles */
function ben(P){let S=P.stop.filter(s=>!s.skjult),ud=[],før=null;S.forEach((s,i)=>{if(!harSted(s))return;if(før){let t=s.vej||P.rute.type,a=vist(før),b=vist(s),r;if(t==='ingen')r=null;else if(t==='lige')r={p:[...a,...b]};else if(t==='bue'){let p=[],mx=(a[0]+b[0])/2-(b[1]-a[1])*.22,my=(a[1]+b[1])/2+(b[0]-a[0])*.22;for(let n=0;n<=24;n++){let q=n/24,u=1-q;p.push(u*u*a[0]+2*u*q*mx+q*q*b[0],u*u*a[1]+2*u*q*my+q*q*b[1])}r={p}}else if(t==='manuel')r=s.bane.length?{p:[...a,...s.bane.flatMap(p=>PROJ.frem(p)),...b]}:{fejl:'Ruten er ikke tegnet endnu.'};else r=beregnRute(t,a,b);if(r)ud.push({...r,i,s,t,km:r.km||(r.p&&t==='manuel'?længde(r.p)/1000:0)})}før=s});return ud}
