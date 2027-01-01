/* KORTSPOR: den færdige grafik. Alt herfra er ren HTML, CSS og SVG uden scripts. */
const KF={vand:'#cddbe1',land:'#fbf9f4',skov:'#dde7d3',by:'#eee5d8',sort:'#231f20',kant:'#d9d2c6',
vej:[[[6,7],0,4,'#d3d0ca'],[[5],0,5,'#cbc7c0'],[[4],3.5,7,'#c0bbb2'],[[3],4.5,9,'#b5afa5'],[[2,1,0,12,13],6.5,12,'#a59e93']]};
const FORM={a:{n:'Klassisk',h:1000},b:{n:'Kort øverst',h:760},c:{n:'Lodret fortælling',h:800}},KW=1280,ACC='#f58b1b';
const NOTE='Den prikkede linje viser rækkefølgen, ikke en rute.';
const harSted=s=>Number.isFinite(s.lat)&&Number.isFinite(s.lon),xy=s=>PROJ.frem([s.lon,s.lat]);
/* Et stops udsnit: midte i meter og bredde i meter. Følger markøren, til journalisten låser det */
const udsnit=s=>{let[x,y]=s.midte?PROJ.frem(s.midte):xy(s);return{x,y,b:s.bredde}};
function oversigtUdsnit(P,h){if(P.midte){let[x,y]=PROJ.frem(P.midte);return{x,y,b:P.bredde}}
let p=P.stop.filter(s=>!s.skjult&&harSted(s)).map(xy);if(!p.length){let[x,y,b]=udstræk(['Slagelse','Sorø','Næstved','Faxe','Vordingborg']);return{x,y,b:b*Math.max(1,1000/h)}}
let X=p.map(a=>a[0]),Y=p.map(a=>a[1]),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
return{x:(x0+x1)/2,y:(y0+y1)/2,b:Math.max(2400,(x1-x0)*1.5,(y1-y0)*KW/h*1.55)}}

/* ---------- Kort som SVG ---------- */
const areal=p=>{let a=0;for(let i=0,n=p.length,k=n-2;i<n;k=i,i+=2)a+=p[k]*p[i+1]-p[i]*p[k+1];return a/2};
const vend=p=>{let u=[];for(let i=p.length-2;i>=0;i-=2)u.push(p[i],p[i+1]);return u};
function stiTekst(p,luk){let x=Math.round(p[0]),y=Math.round(p[1]),t='M'+x+' '+y,l='';for(let i=2;i<p.length;i+=2){let a=Math.round(p[i]),b=Math.round(p[i+1]);if(a===x&&b===y)continue;let q=a-x,w=b-y;l+=(l&&q>=0?' ':'')+q+(w<0?'':' ')+w;x=a;y=b}return l?t+'l'+l+(luk?'z':''):''}
/* Samler linjestykker, der mødes ende mod ende, så koden fylder mindre */
function saml(l){let ender=new Map,nøgle=(x,y)=>Math.round(x)+','+Math.round(y),brugt=new Uint8Array(l.length),ud=[];
l.forEach((p,i)=>{for(let e of[0,1]){let k=e?nøgle(p.at(-2),p.at(-1)):nøgle(p[0],p[1]);(ender.get(k)||ender.set(k,[]).get(k)).push([i,e])}});
l.forEach((p,i)=>{if(brugt[i])return;brugt[i]=1;let r=p.slice();for(let side=0;side<2;side++){for(;;){let k=nøgle(r.at(-2),r.at(-1)),n=ender.get(k);if(!n||n.length!==2)break;let m=n.find(([j])=>!brugt[j]);if(!m)break;brugt[m[0]]=1;let q=m[1]?vend(l[m[0]]):l[m[0]];for(let j=2;j<q.length;j++)r.push(q[j])}r=vend(r)}ud.push(r)});return ud}
const længde=p=>{let l=0;for(let i=2;i<p.length;i+=2)l+=Math.hypot(p[i]-p[i-2],p[i+1]-p[i-1]);return l};
function linjeDele(P,i,f,c){let ud=[],run=null,px,py,q=P.xy;for(let j=P.fra[i],e=P.fra[i+1],s=j;j<e;j++){let[x,y]=f(q[2*j],q[2*j+1]);if(j>s){if(Math.max(x,px)<c[0]||Math.min(x,px)>c[2]||Math.max(y,py)<c[1]||Math.min(y,py)>c[3])run=null;else{if(!run)ud.push(run=[px,py]);run.push(x,y)}}px=x;py=y}return ud}
function fladeSti(K,klasser,f,c,m,mindst,tol){let d='';for(let q of K.flader){if(!klasser.includes(q.k))continue;for(let r=q.r;r<q.r+q.n;r++){if(!rammer(K.R.box,r,m))continue;let p=[];for(let j=K.R.fra[r];j<K.R.fra[r+1];j++)p.push(...f(K.R.xy[2*j],K.R.xy[2*j+1]));
p=klip(p,c);if(p.length<6)continue;let a=areal(p);if(Math.abs(a)<mindst)continue;p.push(p[0],p[1]);p=forenkl(p,tol);p.length-=2;if(p.length<6)continue;/* yderringe én vej og huller den anden, så naboflader ikke ophæver hinanden */
if((areal(p)>0)===(r>q.r))p=vend(p);d+=stiTekst(p,1)}}return d}
/* Skubber markører fra hinanden, når de ellers ville dække hinanden. Den aktive bliver liggende, og en tynd streg viser det rigtige sted */
function spred(st,aktiv,h){const A=84;st.forEach(s=>s.v=s.q.slice());for(let n=0;n<60;n++){let rørt=false;for(let i=0;i<st.length;i++)for(let j=i+1;j<st.length;j++){let a=st[i],b=st[j],dx=b.v[0]-a.v[0],dy=b.v[1]-a.v[1],d=Math.hypot(dx,dy);if(d>=A-.5)continue;rørt=true;if(d<1){let v=i*2.4+.6;dx=Math.cos(v);dy=Math.sin(v);d=1}let m=(A-d)/d,fa=a.i===aktiv?0:b.i===aktiv?1:.5;a.v[0]-=dx*m*fa;a.v[1]-=dy*m*fa;b.v[0]+=dx*m*(1-fa);b.v[1]+=dy*m*(1-fa)}for(let s of st)if(s.q[0]>=0&&s.q[1]>=0&&s.q[0]<=KW&&s.q[1]<=h){s.v[0]=clamp(s.v[0],44,KW-44);s.v[1]=clamp(s.v[1],44,h-44)}if(!rørt)break}}
function kortSVG(P,u,aktiv,p,navn,h){let k=KW/u.b,x0=u.x-u.b/2,y0=u.y+h/k/2,f=(x,y)=>[(x-x0)*k,(y0-y)*k],c=[-12,-12,KW+12,h+12],m=[x0-12/k,y0-(h+12)/k,x0+(KW+12)/k,y0+12/k],ov=u.b>8000,fjern=u.b>45000,tol=ov?1.3:.9,T=P.kort;
let o='<rect width="'+KW+'" height="'+h+'" fill="'+KF.vand+'"/>',sti=(d,a)=>d?'<path '+a+' d="'+d+'"/>':'';
let inde=m[0]>=area[0]&&m[1]>=area[1]&&m[2]<=area[2]&&m[3]<=area[3];
if(!inde)o+=sti(fladeSti(DM,[0,4],f,c,m,30,1.3),'fill="'+KF.land+'" stroke="'+(T.kommuner?KF.kant:KF.land)+'" stroke-width="2"');
if(inde){for(let[kl,far,a]of[[0,KF.land,20],[2,KF.by,250],[1,KF.skov,350],[3,KF.vand,90]])o+=sti(fladeSti(D,[kl],f,c,m,a*(fjern?4:ov?2:1),tol),'fill="'+far+'"')}
let linjer=kl=>{let l=[];D.kl.forEach((x,i)=>{if(kl.includes(x)&&rammer(D.L.box,i,m))l.push(...linjeDele(D.L,i,f,c))});return saml(l).filter(q=>længde(q)>(fjern?14:6)).map(q=>stiTekst(forenkl(q,tol))).join('')};
o+='<g fill="none" stroke-linejoin="round" stroke-linecap="round">';
if(inde&&!fjern)o+=sti(linjer([11]),'stroke="'+KF.vand+'" stroke-width="'+(ov?3:5)+'"');
if(inde&&T.kommuner)o+=sti(linjer([14]),'stroke="#8d8479" stroke-width="3" stroke-dasharray="3 9"');
if(u.b<130000)for(let[kl,a,b,far]of KF.vej){let w=ov?a:b;if(w&&!(fjern&&kl[0]>3))o+=sti(linjer(kl),'stroke="'+far+'" stroke-width="'+(fjern?w*.6:w)+'"')}
if(T.jernbane&&u.b<60000)o+=sti(linjer([10]),'stroke="#77716a" stroke-width="'+(ov?3:4)+'" stroke-dasharray="14 8" stroke-linecap="butt"');
let st=P.stop.filter(s=>!s.skjult).map((s,i)=>({i,s,q:harSted(s)?f(...xy(s)):null})).filter(s=>s.q);spred(st,aktiv,h);
if(T.linje&&st.length>1)o+=sti('M'+st.map(s=>s.q.map(Math.round).join(' ')).join(' '),'stroke="'+KF.sort+'" stroke-width="5" stroke-dasharray="2 13"');
o+='</g>';
/* Navne: vigtigste først, og intet overlap med markører eller andre navne */
let opt=st.map(({v:[x,y]})=>[x-62,y-62,x+62,y+62]),t='',brugt=new Set,ram=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];if(T.maal)opt.push([0,h-90,430,h]);
if(T.navne&&inde){let kand=D.steder.filter(s=>s.t<7&&(T.smaa||![3,4].includes(s.t))&&!(ov&&s.t===3&&s.r<12)&&!(fjern&&(s.t>2&&s.t!==6||s.t===2&&s.r<14))).map(s=>({s,q:f(s.x,s.y)})).filter(({q:[x,y]})=>x>0&&x<KW&&y>0&&y<h).sort((a,b)=>{let v=({s})=>(s.t===6?-1:s.t===5?2:s.t)*100-s.r;return v(a)-v(b)||a.s.n.localeCompare(b.s.n,'da')});
for(let{s,q:[x,y]}of kand){if(brugt.has(s.n)||brugt.size>=26)continue;let z=s.t<2?46:s.t===2||s.t===6?36:31,b=s.n.length*z*.56,plads=[[0,0],[0,-75],[0,85],[b/2+70,0],[-b/2-70,0],[b/2+40,-60],[-b/2-40,-60],[b/2+40,70],[-b/2-40,70]].map(([i,j])=>[x+i-b/2-8,y+j-z*.8,x+i+b/2+8,y+j+z*.4,x+i,y+j]).find(r=>r[0]>8&&r[2]<KW-8&&r[1]>8&&r[3]<h-8&&!opt.some(a=>ram(a,r)));
if(!plads)continue;opt.push(plads);brugt.add(s.n);t+='<text class="'+p+(s.t===3||s.t===4||s.t===5?'z':'y')+'" x="'+Math.round(plads[4])+'" y="'+Math.round(plads[5])+'" font-size="'+z+'"'+(s.t===6?' fill="#3c6475" font-style="italic"':'')+'>'+esc(s.n)+'</text>'}}
if(t)o+='<g text-anchor="middle" font-weight="600" fill="'+KF.sort+'" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">'+t+'</g>';
if(T.maal){let v=[100000,50000,20000,10000,5000,2000,1000,500,200,100].find(v=>v*k<360)||100,l=Math.round(v*k);o+='<path d="M34 '+(h-46)+'v14h'+l+'v-14" fill="none" stroke="'+KF.sort+'" stroke-width="5"/><text class="'+p+'q" x="'+(50+l)+'" y="'+(h-28)+'" font-size="30" fill="'+KF.sort+'" stroke="#fff" stroke-width="7" paint-order="stroke">'+(v>=1000?v/1000+' km':v+' m')+'</text>'}
for(let{q:[a,b],v:[x,y]}of st)if(Math.hypot(a-x,b-y)>14&&a>0&&b>0&&a<KW&&b<h)o+='<path d="M'+Math.round(a)+' '+Math.round(b)+'L'+Math.round(x)+' '+Math.round(y)+'" stroke="'+KF.sort+'" stroke-width="4"/><circle cx="'+Math.round(a)+'" cy="'+Math.round(b)+'" r="8" fill="'+KF.sort+'"/>';
for(let{i,s,v:[x,y]}of st.slice().sort((a,b)=>(a.i===aktiv)-(b.i===aktiv)||b.i-a.i)){if(x<-40||y<-40||x>KW+40||y>h+40)continue;let på=aktiv==null||i===aktiv;
o+='<g transform="translate('+Math.round(x)+' '+Math.round(y)+')"><g class="'+p+'m">'+(i===aktiv?'<circle r="50" fill="none" stroke="'+KF.sort+'" stroke-width="6"/>':'')+'<circle r="36" fill="'+(på?ACC:'#fff')+'" stroke="'+KF.sort+'" stroke-width="5"/><text y="14" font-size="40" font-weight="700" text-anchor="middle" fill="'+KF.sort+'">'+(i+1)+'</text></g></g>'}
return{svg:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+KW+' '+h+'" width="100%" role="img" aria-label="'+esc(navn)+'" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" style="display:block;width:100%;height:auto">'+o+'</svg>',pkt:st.map(({i,v:[x,y]})=>({i,x:100*x/KW,y:100*y/h})),grov:!inde}}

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

/* ---------- CSS. {P} er fortællingens eget præfiks ---------- */
function css(p,P,metode,iframe,n){let r='#'+p,lav=(f,s)=>Array.from({length:n+1},(_,i)=>f(i)).join(','),b=P.form==='b',maks=b?760:1000;
return`${r}{all:revert;display:block;position:relative;container-type:inline-size;box-sizing:border-box;max-width:${iframe?'none':maks+'px'};margin:${iframe?0:'24px auto'};background:#f7efe3;color:#231f20;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-align:left;${iframe?'border:0;min-height:100vh;display:flex;flex-direction:column':'border:1px solid #dcd4c8;border-radius:9px'};overflow:hidden}
${r} *:not(svg,svg *){all:revert;box-sizing:border-box;font-family:inherit}
${r} *:not(svg,svg *)::before,${r} *:not(svg,svg *)::after{content:none}
${r} li::marker{color:inherit;font-weight:inherit}
${r} svg{display:block!important;width:100%!important;height:auto!important;max-width:none!important;margin:0!important}
${metode==='klik'?`${r} .${p}r{display:block!important;position:absolute;left:0;top:0;width:1px;height:100%;margin:0;opacity:0;pointer-events:none;appearance:none}
${r} .${p}r~* .${p}n{display:flex!important;flex-wrap:wrap;gap:6px;padding:10px;background:#231f20}
${r} .${p}n label{display:block;padding:7px 13px;min-width:40px;text-align:center;background:#fff;color:#231f20;border-radius:7px;font-size:15px;font-weight:600;line-height:1.5;cursor:pointer}
${r} .${p}n label:hover{background:#ffe3bf}
${r} .${p}n .${p}a{background:${ACC};text-decoration:underline;text-underline-offset:3px}
${r} .${p}r:focus-visible~* .${p}a{outline:3px solid #fff;outline-offset:2px}
${r} .${p}ps{display:grid;grid-template-columns:minmax(0,1fr)${iframe?';flex:1':''}}
${r} .${p}r~.${p}ps>.${p}p{grid-area:1/1;visibility:hidden;opacity:0}
${lav(i=>`${r}-r${i}:checked~.${p}ps>.${p}p${i}`)}{visibility:visible!important;opacity:1!important}
${r} .${p}r~* .${p}h{display:block!important;position:absolute;width:44px;height:44px;transform:translate(-50%,-50%);border-radius:50%;cursor:pointer;font-size:0}
${r} .${p}h:hover{box-shadow:0 0 0 3px #231f20}
${r} .${p}r~* .${p}g{display:flex!important;justify-content:space-between;gap:8px;margin-top:auto;padding-top:6px}
${r} .${p}g label{padding:10px 14px;border:1px solid #b9aea3;border-radius:7px;background:#fff;font-size:15px;font-weight:600;cursor:pointer}
${r} .${p}g label:hover{background:#ffe3bf}
${r} .${p}g .${p}f{margin-left:auto;background:${ACC};border-color:${ACC}}
@media (prefers-reduced-motion:reduce){${r} .${p}p{transition:none}}`:`${r} .${p}d{display:block;border-top:1px solid #dcd4c8;background:#fcf9f4}
${r} .${p}d>summary{display:flex;align-items:center;gap:10px;padding:12px 16px;font-weight:600;font-size:17px;cursor:pointer;list-style:none;background:#fff}
${r} .${p}d>summary::-webkit-details-marker{display:none}
${r} .${p}d>summary::after{content:'Vis';margin-left:auto;font-size:14px;text-decoration:underline}
${r} .${p}d[open]>summary::after{content:'Skjul'}
${r} .${p}d>summary:hover{background:#ffe3bf}
${r} .${p}d>summary:focus-visible{outline:3px solid #231f20;outline-offset:-3px}
${r} .${p}i{flex:none;width:30px;height:30px;border-radius:50%;border:2px solid #231f20;background:${ACC};text-align:center;line-height:26px;font-size:15px}`}
${r} .${p}p{display:flex;flex-direction:column;min-width:0;transition:opacity .25s}
${r} .${p}j{display:flex;flex-direction:column;flex:1}
${r} .${p}u{display:block;background:#fcf9f4}
${r} .${p}k{display:block;position:relative;margin:0;overflow:hidden}
${r} .${p}c{display:block;padding:5px 12px;font-size:12px;line-height:1.5;color:#5f5852}
${r} .${p}c a{color:#5f5852}
${r} .${p}b{display:flex;flex-direction:column;flex:1;padding:18px;min-width:0;overflow-wrap:anywhere}
${r} .${p}o{display:block;margin:0 0 4px;font-size:14px;font-weight:600;color:#5f5852}
${r} .${p}t{display:block;margin:0 0 10px;font-size:26px;line-height:1.2;font-weight:700;letter-spacing:-.4px}
${r} .${p}x{display:block;margin:0 0 12px;font-size:17px;line-height:1.55}
${r} .${p}w{font-size:19px;line-height:1.45}
${r} .${p}l{display:block;margin:0 0 12px;padding-left:24px;font-size:17px;line-height:1.55}
${r} .${p}b a{color:#231f20;text-decoration:underline}
${r} .${p}e{display:block;margin:0 0 12px;padding:12px 14px;background:#fff;border:1px solid #dcd4c8;border-radius:7px}
${r} .${p}e>:last-child{margin-bottom:0}
${r} .${p}v{display:block;margin:0 0 14px;padding:2px 0 2px 14px;border-left:4px solid ${ACC};font-size:19px;line-height:1.45}
${r} .${p}v cite{display:block;margin-top:4px;font-size:14px;font-style:normal;color:#5f5852}
${r} .${p}s{display:block;margin:0 0 10px;font-size:13px;line-height:1.5;color:#5f5852}
${b?'':`@container (min-width:640px){${r} .${p}j{display:grid;grid-template-columns:minmax(0,58fr) minmax(0,42fr)}${r} .${p}j>.${p}b:only-child{grid-column:1/-1}${r} .${p}b{padding:22px}}`}
@container (max-width:480px){${r} .${p}m{transform:scale(1.5)}${r} text.${p}y{font-size:50px}${r} text.${p}q{font-size:44px}${r} text.${p}z{display:none}}`.replace(/\n/g,'')}

/* ---------- Fortællingen. Metode: klik, fold eller statisk ---------- */
/* Skjuler knapper, hvis CMS'et fjerner CSS-blokken. Attributten hidden kan ikke bruges: sider med Tailwind tvinger den skjult med !important i et @layer, og det slår al anden CSS */
const SK='style="display:none"';
const nytPræfiks=()=>'ks'+Array.from(crypto.getRandomValues(new Uint8Array(4)),b=>(b%36).toString(36)).join('');
function fortælling(P,{metode,iframe=false,p=nytPræfiks()}){let S=P.stop.filter(s=>!s.skjult),n=S.length,h=FORM[P.form].h,stat=metode==='statisk';
let F="float:none;font-style:normal;text-transform:none;letter-spacing:normal;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#231f20;",STIL={o:'margin:0 0 4px;font-size:14px;line-height:1.5;font-weight:600;color:#5f5852',t:'margin:0 0 10px;font-size:26px;line-height:1.2;font-weight:700',x:'margin:0 0 12px;font-size:17px;line-height:1.55',w:'margin:0 0 12px;font-size:19px;line-height:1.45',l:'margin:0 0 12px;padding-left:24px;font-size:17px;line-height:1.55',s:'margin:0 0 10px;font-size:13px;line-height:1.5;color:#5f5852',v:'display:block;margin:0 0 14px;padding:2px 0 2px 14px;border:0;border-left:4px solid '+ACC+';font-size:19px;line-height:1.45',e:'display:block;margin:0 0 12px;padding:12px 14px 2px;background:#fff;border:1px solid #dcd4c8;border-radius:7px'};
let el=(tag,k,ind)=>'<'+tag+(stat?' style="'+F+STIL[k.at(-1)]+'"':' class="'+[...k].map(c=>p+c).join(' ')+'"')+'>'+ind+'</'+tag+'>';
let tekst=t=>rig(t,a=>el('p','x',a),l=>el('ul','l',l.map(a=>'<li>'+a+'</li>').join(''))),lille=t=>t?el('p','s',t):'';
let navnAf=s=>s.sted||s.rubrik||'Uden navn';
let harLinje=P.kort.linje&&S.filter(harSted).length>1,kred='<a href="https://www.openstreetmap.org/copyright">'+KILDE+'</a>'+(harLinje?'. '+NOTE:'');
let kortDel=i=>{let u,navn;if(i<0){if(!S.some(harSted))return'';u=oversigtUdsnit(P,h);navn='Kort over alle stop: '+S.map((s,j)=>j+1+'. '+navnAf(s)).join(', ')}else{if(!harSted(S[i]))return'';u=udsnit(S[i]);navn='Kort over stop '+(i+1)+': '+navnAf(S[i])}
let k=kortSVG(P,u,i<0?null:i,p,navn,h);if(stat)return k.svg.replace('display:block;width:100%;height:auto','display:block!important;width:100%!important;height:auto!important;max-width:none!important;float:none')+'<p style="'+F+'margin:0;padding:5px 12px;font-size:12px;line-height:1.5;color:#5f5852">'+kred+'</p>';
let hit=metode==='klik'?k.pkt.filter(q=>q.i!==i&&q.x>0&&q.x<100&&q.y>0&&q.y<100).map(q=>'<label for="'+p+'-r'+(q.i+1)+'" class="'+p+'h" style="display:none;left:'+q.x.toFixed(1)+'%;top:'+q.y.toFixed(1)+'%" title="'+esc(navnAf(S[q.i]))+'">'+(q.i+1)+'</label>').join(''):'';
return'<div class="'+p+'u"><div class="'+p+'k">'+k.svg+hit+'</div><small class="'+p+'c">'+kred+'</small></div>'};
let intro=()=>(P.over?el('p','o',esc(P.over)):'')+(P.titel?el('h2','t',esc(P.titel)):'')+(P.manchet?el('p',stat?'w':'xw',linjeTekst(P.manchet)):'')+tekst(P.tekst)+(!stat&&n?'<ol class="'+p+'l">'+S.map(s=>'<li>'+esc(navnAf(s))+'</li>').join('')+'</ol>':'')+lille([P.forfatter?'Af '+esc(P.forfatter):'',datoTekst(P.dato)].filter(Boolean).join(', '))+lille(P.kilde?'Kilde: '+linjeTekst(P.kilde):'');
let stop=(s,i)=>{let tid=tidTekst(s.dato,s.tid),l=godtLink(s.link||'');return el('p','o',metode==='fold'?'Stop '+(i+1)+' af '+n:'Stop '+(i+1)+' af '+n+(s.sted?': '+esc(s.sted):''))+lille([tid,esc(s.adresse)].filter(Boolean).join(' · '))+(s.over?el('p','o',esc(s.over)):'')+(s.rubrik?el('h3','t',esc(s.rubrik)):'')+tekst(s.tekst)+(s.citat?el('blockquote','v','»'+linjeTekst(s.citat)+'«'+(s.citatperson?'<cite'+(stat?' style="display:block;font-size:14px;font-style:normal;color:#5f5852"':'')+'>'+esc(s.citatperson)+'</cite>':'')):'')+(s.fakta?el('div','e',(stat?'<strong style="'+F+'display:block;font-size:16px;margin:0 0 6px">Fakta</strong>':el('p','o','Fakta'))+tekst(s.fakta)):'')+(l?el('p','x','<a href="'+esc(l)+'">'+esc(s.linktekst||new URL(l).hostname||l)+'</a>'):'')+lille(s.kilde?'Kilde: '+linjeTekst(s.kilde):'')};
let slut=P.slut?tekst(P.slut):'',mærke='aria-label="'+esc(P.titel||'Geografisk fortælling')+'"';
if(stat){let B=x=>x?'<div style="display:block;float:none;border:0;margin:0;padding:18px 18px 10px">'+x+'</div>':'';
return'<section '+mærke+' style="display:block;padding:0;max-width:'+(iframe?'none':'700px')+';margin:'+(iframe?0:'24px auto')+';background:#f7efe3;'+(iframe?'border:0':'border:1px solid #dcd4c8;border-radius:9px')+';overflow:hidden">'+B(intro())+kortDel(-1)+S.map((s,i)=>'<div style="display:block;float:none;margin:0;padding:0;border:0;border-top:1px solid #dcd4c8">'+kortDel(i)+B(stop(s,i)+(i===n-1?slut:''))+'</div>').join('')+'</section>'}
let stil='<style>'+css(p,P,metode,iframe,n)+'</style>',hoved='<section id="'+p+'" '+mærke+'>'+stil;
if(metode==='fold')return hoved+'<div class="'+p+'p"><div class="'+p+'j">'+kortDel(-1)+'<div class="'+p+'b">'+intro()+'</div></div></div>'+S.map((s,i)=>'<details class="'+p+'d" name="'+p+'-d"'+(i?'':' open')+'><summary><span class="'+p+'i">'+(i+1)+'</span> '+esc(navnAf(s))+'</summary><div class="'+p+'p"><div class="'+p+'j">'+kortDel(i)+'<div class="'+p+'b">'+stop(s,i)+(i===n-1?slut:'')+'</div></div></div></details>').join('')+'</section>';
let til=(i,t,k='')=>'<label for="'+p+'-r'+i+'"'+(k?' class="'+p+k+'"':'')+'>'+t+'</label>',numre=a=>'<div '+SK+' class="'+p+'n">'+Array.from({length:n+1},(_,i)=>til(i,i||'Oversigt',i===a?'a':'')).join('')+'</div>';
let panel=(i,kort,ind,nav)=>'<div class="'+p+'p '+p+'p'+i+'">'+(n?numre(i):'')+'<div class="'+p+'j">'+kort+'<div class="'+p+'b">'+ind+(nav?'<div '+SK+' class="'+p+'g">'+nav+'</div>':'')+'</div></div></div>';
return hoved+Array.from({length:n+1},(_,i)=>'<input '+SK+' type="radio" name="'+p+'-v" id="'+p+'-r'+i+'" class="'+p+'r" aria-label="'+(i?'Stop '+i+': '+esc(navnAf(S[i-1])):'Oversigt')+'"'+(i?'':' checked')+'>').join('')+'<div class="'+p+'ps">'+panel(0,kortDel(-1),intro(),n?til(1,'Start turen','f'):'')+S.map((s,i)=>panel(i+1,kortDel(i),stop(s,i)+(i===n-1?slut:''),til(i,i?'Forrige':'Oversigt')+til((i+2)%(n+1),i===n-1?'Til oversigten':'Næste','f'))).join('')+'</div></section>'}
const helSide=(t,k,ramme)=>'<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(t||'Geografisk fortælling')+'</title>'+(ramme?'<base target="_blank">':'')+'</head><body style="margin:0;background:#f7efe3">'+k+'</body></html>';
const iframeKode=(t,side,h)=>'<iframe title="'+esc(t||'Geografisk fortælling')+'" width="100%" height="'+h.smal+'" loading="lazy" style="display:block;width:100%;height:'+h.smal+'px;height:clamp('+Math.min(h.bred,h.smal)+'px,(700px - 100vw)*999,'+Math.max(h.bred,h.smal)+'px);border:0" sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc="'+esc(side)+'"></iframe>';

/* ---------- Kontrol af den færdige kode ---------- */
function kontrol(kode,P){let fejl=[],adv=[],doc=new DOMParser().parseFromString(kode,'text/html'),docs=[doc];for(let f of doc.querySelectorAll('iframe[srcdoc]'))docs.push(new DOMParser().parseFromString(f.getAttribute('srcdoc'),'text/html'));
for(let d of docs){if(d.querySelector('script'))fejl.push('Koden indeholder et script.');let ids=new Set;for(let e of d.querySelectorAll('*')){for(let a of e.attributes){if(/^on/i.test(a.name))fejl.push('Koden indeholder en event handler: '+a.name);if(/^\s*(javascript|vbscript):/i.test(a.value))fejl.push('Koden indeholder et JavaScript-link.')}if(e.id){if(ids.has(e.id))fejl.push('ID bruges to gange: '+e.id);ids.add(e.id)}
if(e.matches('link,object,embed,img[src^="http"],source,video,audio,iframe[src]'))fejl.push('Koden henter noget udefra: '+e.localName)}for(let s of d.querySelectorAll('style'))if(/@import|url\(/i.test(s.textContent))fejl.push('CSS\'en henter noget udefra.')}
if(docs.at(-1).querySelector('svg')&&!docs.at(-1).body.textContent.includes(KILDE))fejl.push('Kortkrediteringen mangler.');
let kb=new Blob([kode]).size/1000;if(kb>150)adv.push('Koden fylder mere end 150 kB. Zoom ind på de stop, der viser et stort område, eller slå mindre stednavne fra.');
return{fejl:[...new Set(fejl)],adv,kb,tegn:kode.length}}
function mangler(P){let fejl=[],adv=[],S=P.stop.filter(s=>!s.skjult),før={};if(!P.titel.trim())fejl.push({t:'Fortællingen mangler en rubrik.',i:-1});if(!S.length)fejl.push({t:'Der er ingen synlige stop.',i:-1});
S.forEach((s,j)=>{let i=P.stop.indexOf(s),n='Stop '+(j+1)+(s.sted?' ('+s.sted+')':'');if(!harSted(s))fejl.push({t:n+' mangler en placering på kortet.',i});else{let k=s.lat.toFixed(5)+','+s.lon.toFixed(5);if(k in før)adv.push({t:n+' ligger præcis samme sted som stop '+(før[k]+1)+'.',i});før[k]??=j;if(!detaljeret(...xy(s))&&!kommuneDetalje(s))adv.push({t:n+' ligger uden for det detaljerede kort. Her vises kun omrids.',i})}
if(!s.rubrik.trim())adv.push({t:n+' mangler en rubrik.',i});if(!s.tekst.trim()&&!s.fakta.trim()&&!s.citat.trim())adv.push({t:n+' har ingen tekst.',i});if(s.link.trim()&&!godtLink(s.link))fejl.push({t:n+' har et ugyldigt link.',i});if(s.citat.trim()&&!s.citatperson.trim())adv.push({t:n+' har et citat uden person.',i})});return{fejl,adv}}
/* Punkter på vandet tæt på de fem kommuner er også dækket */
const kommuneDetalje=s=>{let[x,y]=xy(s);return[[3e3,0],[-3e3,0],[0,3e3],[0,-3e3]].some(([a,b])=>detaljeret(x+a,y+b))};
