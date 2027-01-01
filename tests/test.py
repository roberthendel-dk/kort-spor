"""Browsertest af værktøjet og den færdige kode. Skriver også filerne i eksempler/.
Brug: python3 tests/test.py [mappe til skærmbilleder]"""
import json, re, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent; EX=R/"eksempler"; SK=Path(sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp()); SK.mkdir(exist_ok=True)
fejl=[]; n=0
def ok(b,t,x=""):
    global n; n+=1
    if not b: fejl.append(t); print("FEJL",t,str(x)[:1500])
OND="*{margin:3px;padding:2px;letter-spacing:1px} p,label,a,h2,h3,small{color:red;font:italic 30px serif;text-transform:uppercase;float:left} label,input{display:inline-block;width:100%} div{display:flex;border:2px solid blue} svg{width:20px;height:20px;max-width:30px} section{background:lime;padding:50px}"
side=lambda k,w=700,c="":f'<!doctype html><html lang=da><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{{margin:0 auto;max-width:{w}px}}{c}</style><div style="height:600px">Før</div>{k}<div style="height:900px">Efter</div>'
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport=dict(width=1400,height=1000),accept_downloads=True,locale="da-DK"); c.grant_permissions(["clipboard-read","clipboard-write"])
    net=[]; c.on("request",lambda r:net.append(r.url) if not r.url.startswith(("file:","data:","blob:","about:","https://medier.example/")) else None)
    g=c.new_page(); js=[]; g.on("pageerror",lambda e:js.append(str(e))); g.on("console",lambda m:js.append(m.text) if m.type=="error" else None)
    def vent(x):
        for _ in range(80):
            if g.evaluate(x): return
            g.wait_for_timeout(100)
    def aabn(): g.goto((R/"index.html").as_uri()); g.wait_for_selector("body[data-klar]",timeout=30000); g.wait_for_timeout(200)
    P=lambda:g.evaluate("JSON.parse(JSON.stringify(P))"); q=g.locator; v=lambda ms=250:g.wait_for_timeout(ms); klip=lambda:g.evaluate("navigator.clipboard.readText()")
    aabn(); ok(q("#stopliste li").count()==6 and q("#antal").inner_text()=="6","demo har seks stop")
    # præcision: frem og tilbage, og markørens plads i SVG
    ok(g.evaluate("(()=>{let m=0;for(let[a,b]of[[11.7558,55.2253],[8.1,57.5],[15,55.1],[12.5,55.7]]){let[x,y]=PROJ.tilbage(PROJ.frem([a,b]));m=Math.max(m,Math.abs(x-a),Math.abs(y-b))}return m})()")<2e-6,"projektion frem og tilbage")
    afv=g.evaluate("P.stop.map((s,i)=>{let u=udsnit(s),k=kortSVG(P,u,i,'q','',1000),p=k.pkt.find(q=>q.i===i),[x,y]=xy(s);return Math.hypot(u.x-u.b/2+p.x/100*u.b-x,u.y+500/1280*u.b-p.y/100*1000/1280*u.b-y)})"); ok(max(afv)<.1,"aktiv markør ligger rigtigt i alle udsnit",afv)
    ok(g.evaluate("(()=>{let b=1e9,[x,y]=xy(P.stop[4]);D.kl.forEach((k,i)=>{if(k<9){let[d]=afstand(i,x,y,b);if(d<b)b=d}});return b})()")<15,"Græshoppebroen ligger på vejen over broen")
    # nyt stop med søgning på adresse
    q("#introknap").click(); q("#tilfoej").click(); v(); ok(q("#placer").get_attribute("aria-pressed")=="true" and "Mangler sted" in q("#stopliste").inner_text(),"nyt stop uden sted markeres")
    q("#find").fill("Algade 12 Vordingborg"); v(); ok("Algade 12" in q("#hits li").first.inner_text(),"adressesøgning",q("#hits").inner_text()); g.keyboard.press("Enter"); v()
    s=P()["stop"][6]; ok(s["sted"]=="Algade 12" and "Vordingborg" in s["adresse"] and 54.9<s["lat"]<55.1,"adresse placerer stoppet",s)
    for t,f in(("praesto","Præstø"),("Enø Kystvej","Enø Kystvej"),("55.2253, 11.7558","55.22530"),("https://www.google.com/maps/place/x/@55.2,11.7,15z/data=!3d55.2253!4d11.7558","55.22530"),("56.15, 10.21","56.15000"),("findesikke xyz","Ingen by")):
        q("#find").fill(t); v(150); ok(f in q("#hits").inner_text(),"søgning: "+t,q("#hits").inner_text()[:200])
    q("#find").fill("Præstø"); v(150); g.keyboard.press("ArrowDown"); g.keyboard.press("ArrowUp"); g.keyboard.press("Enter"); v(); ok(P()["stop"][6]["sted"]=="Algade 12" and abs(P()["stop"][6]["lat"]-s["lat"])<1e-9,"søgning flytter ikke et placeret stop"); q("#msg button").click(); v(); ok(55.1<P()["stop"][6]["lat"]<55.2,"Flyt stoppet hertil")
    # felter, formatering og løbende lagring
    q("#f-rubrik").fill("Ny rubrik <b>&"); q("#f-tekst").fill("Første afsnit"); q("#f-tekst").select_text(); q(".fm[data-for=f-tekst] [data-f='**']").click(); ok(q("#f-tekst").input_value()=="**Første afsnit**","fed"); q(".fm[data-for=f-tekst] [data-f='**']").click(); ok(q("#f-tekst").input_value()=="Første afsnit","fed fra igen")
    q(".fm[data-for=f-tekst] [data-f='p']").click(); ok(q("#f-tekst").input_value().startswith("- "),"punkter"); q("#f-tekst").fill("Se her"); q("#f-tekst").select_text(); q(".fm[data-for=f-tekst] [data-f='l']").click(); ok("[Se her](https://)"==q("#f-tekst").input_value(),"link"); q("#f-tekst").select_text(); q("#f-tekst").fill("kursiv"); q("#f-tekst").select_text(); q(".fm[data-for=f-tekst] [data-f='*']").click(); ok(q("#f-tekst").input_value()=="*kursiv*","kursiv")
    q("#f-dato").fill("2026-12-31"); q("#f-tid").fill("14:30"); q("#felter summary").first.click(); q("#f-link").fill("javascript:alert(1)"); q("#f-linktekst").click(); ok("ugyldigt" in q("#felter").inner_text(),"ugyldigt link afvises"); q("#f-citat").fill("Et citat"); q("#f-citatperson").fill("En person"); q("#f-fakta").fill("Fakta\n- et\n- to")
    q("#f-koord").fill("vrøvl"); q("#f-adresse").click(); ok("Skriv fx" in q("#felter").inner_text(),"forkert koordinat giver besked"); q("#f-koord").fill("55.1, 11.9"); q("#f-adresse").click(); v(); ok(abs(P()["stop"][6]["lat"]-55.1)<1e-5,"koordinatfelt")
    v(1200); ok(q("#gemt").inner_text()=="Gemt i browseren","gemmes automatisk",q("#gemt").inner_text()); før=P(); g.screenshot(path=SK/"redigering.png",full_page=True); aabn(); nu=P()
    for x in(*før["stop"],*nu["stop"]): x.pop("id")
    ok(før==nu,"projektet er ens efter genindlæsning")
    # rækkefølge, skjul, dupliker, slet, fortryd
    L=lambda:[x["sted"] for x in P()["stop"]]
    q("#stopliste button").nth(1).click(); q("#op").click(); ok(L()[0]=="Gavnø","flyt op"); q("#ned").click(); ok(L()[1]=="Gavnø","flyt ned"); ok(q("#op").is_enabled(),"flyt op aktiv")
    q("#stopliste li").nth(0).drag_to(q("#stopliste li").nth(2)); ok(L()[2]=="Næstved Havn","træk og slip",L()); q("#fortryd").click(); ok(L()[0]=="Næstved Havn","fortryd"); q("#gentag").click(); ok(L()[2]=="Næstved Havn","gentag"); g.keyboard.press("Control+z"); ok(L()[0]=="Næstved Havn","Ctrl+Z")
    q("#stopliste button").nth(0).click(); q("#dupliker").click(); ok(len(L())==8 and L()[1]=="Næstved Havn" and P()["stop"][0]["id"]!=P()["stop"][1]["id"],"dupliker"); q("#skjul").click(); ok(P()["stop"][1]["skjult"] and q("#stopliste .nr").nth(2).inner_text()=="2","skjul ændrer nummerering"); q("#slet").click(); q("#dlg button").nth(1).click(); ok(len(L())==8,"annullér sletning"); q("#slet").click(); q("#dlg .hoved").click(); ok(len(L())==7,"slet")
    # kort: klik, træk i markør, zoom, udsnit, genveje
    q("#stopliste button").nth(0).click(); v(); k=q("#kort").bounding_box(); mx,my=k["x"]+k["width"]/2,k["y"]+k["height"]/2; a=P()["stop"][0]
    g.mouse.move(mx,my); g.mouse.down(); g.mouse.move(mx+60,my-30,steps=5); g.mouse.up(); v(); z=P()["stop"][0]; ok(z["lon"]>a["lon"] and z["lat"]>a["lat"],"træk i markør flytter stoppet"); q("#fortryd").click()
    q("#placer").click(); g.mouse.click(mx-100,my); v(); ok(P()["stop"][0]["lon"]<a["lon"] and q("#placer").get_attribute("aria-pressed")=="false","placér ved klik"); q("#fortryd").click(); v()
    u=g.evaluate("V.u"); g.mouse.move(mx,my); g.mouse.wheel(0,-300); v(); ok(g.evaluate("V.u")<u and q("#laas").is_enabled(),"hjul zoomer"); q("#laas").click(); ok(P()["stop"][0]["bredde"]<3600,"brug dette udsnit"); q("#nulstil").click(); ok(P()["stop"][0]["bredde"]==3600,"nulstil udsnit")
    for zz in("0.5","2"): u=g.evaluate("V.u"); q(f"#zoom [data-z='{zz}']").click(); v(60); ok(abs(g.evaluate("V.u")/u-float(zz))<.01,"zoomknap "+zz)
    x0=g.evaluate("V.x"); g.mouse.move(mx+150,my+90); g.mouse.down(); g.mouse.move(mx+20,my+90,steps=4); g.mouse.up(); v(60); ok(g.evaluate("V.x")>x0,"panorér"); q("#alle").click(); v(60); ok(g.evaluate("P.stop.filter(harSted).every(s=>{let[x,y]=tilPx(...xy(s)),m=mål();return x>0&&y>0&&x<m.w&&y<m.h})"),"vis alle stop")
    q("#kort").focus(); x0=g.evaluate("V.x"); g.keyboard.press("ArrowRight"); ok(g.evaluate("V.x")>x0,"piletaster på kort")
    for i in range(8): q("#genvej").select_option(str(i)); v(80); ok(q("#genvej").input_value()=="","genvej "+str(i)); i in(0,2) and q("#kort").screenshot(path=SK/f"genvej{i}.png")
    q("#alle").click(); v(); q(".pin").nth(1).click(); v(); ok(g.evaluate("idx")==1,"klik på markør vælger stop"); q("#naeste").click(); ok(g.evaluate("idx")==2,"næste"); q("#forrige").click(); ok(g.evaluate("idx")==1,"forrige")
    # fane Kort
    q("[data-fane=kort]").click(); v()
    for f in("vejnavne","nord","mini","etiket","smaa","navne","jernbane","kommuner","maal"): a=P()["kort"][f]; q(f"[data-kort={f}]").click(); ok(P()["kort"][f]!=a,"kortvalg "+f); q("#fortryd").click(); v(60)
    for f in("b","c","a"): q(f"[data-form={f}]").click(); ok(P()["form"]==f,"læserform "+f)
    ok(g.evaluate("kort.scrollTop===0&&kort.scrollLeft===0&&lærred.height>=kort.clientHeight"),"kortet fylder rammen"); g.screenshot(path=SK/"kort.png")
    # kontrol finder fejl og fører til stoppet
    q("[data-fane=eks]").click(); v(900); t=q("#eks").inner_text(); ok("ugyldigt link" in t,"kontrol finder fejl",t[:400]); q("[data-gaa]").first.click(); v(); ok(g.evaluate("fane==='fort'&&idx===6"),"Ret fører til stoppet"); ok(g.evaluate("kontrol('<div onclick=x id=a></div><p id=a><script>1</'+'script><a href=\" javascript:1\">x</a><img src=\"http://x/y\">',P).fejl.length")>=5,"kontrollen fanger forbudt kode")
    # projektfiler
    with g.expect_download() as d: q("#mere summary").click(); q("#gem").click()
    fil=SK/"projekt.json"; d.value.save_as(fil); før=P(); q("#mere summary").click(); q("#nyt").click(); ok(len(P()["stop"])==0,"nyt projekt"); q("[data-fane=eks]").click(); v(700); ok("ingen synlige stop" in q("#eks").inner_text() and not js,"tomt projekt kan eksporteres uden nedbrud",js)
    g.set_input_files("#fil",str(fil)); v(400); nu=P(); [x.pop("id") for x in(*før["stop"],*nu["stop"])]; ok(før==nu,"projektfil er ens efter gem og åbn"); (SK/"x.json").write_text("{}"); g.set_input_files("#fil",str(SK/"x.json")); v(300); ok("ikke et KORTSPOR-projekt" in q("#msg").inner_text(),"forkert fil afvises")
    for i in("hjaelp","om"): q("#mere summary").click(); q("#"+i).click(); ok(q("#dlg").is_visible(),"dialog "+i); q("#dlg button").click()
    q("#mere summary").click(); q("#tema").click(); ok(g.evaluate("document.documentElement.classList.contains('moerk')"),"mørkt tema"); q("[data-fane=fort]").click(); v(); g.screenshot(path=SK/"moerk.png"); q("#mere summary").click(); q("#tema").click()
    # ---------- etape 3 ----------
    q("#mere summary").click(); q("#demo").click(); v(); q("[data-fane=kort]").click(); v(); demo0=P()
    for t in("lige","bue","bil","cykel","gang","ingen"): q("#rtype").select_option(t); v(60); bl=g.evaluate("ben(P).map(b=>[b.t,!!b.p,b.km])"); ok(len(bl)==(0 if t=="ingen" else 5) and all(x[1] for x in bl),"forbindelse "+t,bl)
    for t in("bil","cykel","gang"):
        x=g.evaluate("t=>{let r=beregnRute(t,xy(P.stop[0]),xy(P.stop[1])),m=0,F=FART[t];for(let i=0;i<r.p.length;i+=2){let b=1e9;D.kl.forEach((k,j)=>{if(F[k]&&rammer(D.L.box,j,[r.p[i]-5,r.p[i+1]-5,r.p[i]+5,r.p[i+1]+5])){let[d]=afstand(j,r.p[i],r.p[i+1],b);if(d<b)b=d}});m=Math.max(m,b)}return[m,r.km,Math.hypot(xy(P.stop[0])[0]-xy(P.stop[1])[0],xy(P.stop[0])[1]-xy(P.stop[1])[1])/1000]}",t); ok(x[0]<1 and x[2]<x[1]<x[2]*2.5,"ruten "+t+" følger tilladte veje",x)
    q("#rtype").select_option("bil"); ok("beregnet ad vejnettet" in g.evaluate("fortælling(P,{metode:'klik'})"),"beregnet rute mærkes for læseren"); ok("linje er ikke en rute" in g.evaluate("(P.rute.type='lige',fortælling(P,{metode:'klik'}))") and "beregnet" not in g.evaluate("rutenote(P)"),"lige linje kaldes aldrig en rute")
    g.evaluate("P.rute.type='tog';P.stop=[['Næstved',55.2316,11.7670],['Haslev',55.3236,11.9640]].map(([s,a,b])=>nytStop({sted:s,lat:a,lon:b}))"); x=g.evaluate("ben(P)[0]"); ok(x.get("p") and 12<x["km"]<25,"togstrækning Næstved-Haslev",(x.get("km"),x.get("fejl")))
    x=g.evaluate("(P.rute.type='bil',P.stop[1].lat=56.15,P.stop[1].lon=10.2,ben(P)[0])"); ok("kun beregnes" in x.get("fejl","") and not x.get("p"),"rute uden for området giver besked og ingen linje"); ok(any("Vejen til stop 2 mangler" in t for t in g.evaluate("mangler(P).fejl.map(x=>x.t)")),"manglende rute er en fejl i kontrollen")
    g.evaluate("t=>{P=læsProjekt(t);commit();felter();tegn()}",demo0); v()
    q("#rgrad").check(); x=g.evaluate("(P.rute.type='bil',[1,3].map(i=>(kortSVG(P,udsnit({...P.stop[i],bredde:16000}),i,'q','',1000).svg.match(new RegExp('stroke-width=\"9\" d=','g'))||[]).length))"); ok(x==[1,3],"gradvis rute",x); g.evaluate("t=>{P=læsProjekt(t);commit();felter();tegn()}",demo0)
    # tegning
    q("#alle").click(); v(); k=q("#kort").bounding_box(); kl=lambda x,y:(lambda k:(g.mouse.click(k["x"]+x,k["y"]+y),v(50)))(q("#kort").bounding_box())
    for t,pk in(("linje",[(300,200),(400,250)]),("pil",[(300,300),(420,330),(430,380)]),("område",[(500,200),(600,210),(560,300)]),("cirkel",[(700,300),(740,300)])):
        m=len(P()["tegn"]); q(f"[data-tegn={t}]").click(); [kl(*a) for a in pk]; t=="cirkel" or q("#tfaerdig").click(); v(60); T_=P()["tegn"]; ok(len(T_)==m+1 and T_[-1]["t"]==t and len(T_[-1]["l"])==(1 if t=="cirkel" else len(pk)),"tegn "+t,T_[-1:])
    r0=P()["tegn"][3]["r"]; h_=q(".hank").nth(1).bounding_box(); g.mouse.move(h_["x"]+8,h_["y"]+8); g.mouse.down(); g.mouse.move(h_["x"]+48,h_["y"]+8,steps=4); g.mouse.up(); v(60); ok(P()["tegn"][3]["r"]>r0*1.5,"træk i cirklens kant")
    q("#ttekst").fill("Afspærret <b>"); q("#tbredde").select_option("11"); q("#tstiplet").check(); q("#tved").select_option(index=2); x=P()["tegn"][3]; ok(x["tekst"]=="Afspærret <b>" and x["bredde"]==11 and x["stiplet"] and x["ved"]==P()["stop"][1]["id"],"ret tegning",x); K_=g.evaluate("[null,1,2].map(i=>kortSVG(P,i===null?oversigtUdsnit(P,1000):{...udsnit(P.stop[i]),b:20000},i,'q','',1000).svg.includes('Afspærret &lt;b&gt;'))"); ok(K_==[False,True,False],"tegning vises kun ved det valgte stop",K_)
    q("#tslet").click(); ok(len(P()["tegn"])==3,"slet tegning"); q("[data-tegn=linje]").click(); kl(300,200); q("#tfortryd").click(); v(60); ok(q("#tfortryd").is_disabled(),"fjern punkt"); q("#tstop").click(); v(60); ok(len(P()["tegn"])==3 and q("#tfaerdig").is_hidden(),"annullér tegning")
    q("[data-tegn=linje]").click(); g.keyboard.press("Enter"); g.keyboard.press("ArrowRight"); g.keyboard.press("Enter"); g.keyboard.press("Shift+Enter"); v(60); ok(len(P()["tegn"])==4,"tegn med tastatur")
    for t in("almindelig","graa","moerk","minimal","lys"): q(f"[data-stil={t}]").click(); ok(P()["kort"]["stil"]==t and g.evaluate("stilAf(P).land").lower() in g.evaluate("kortSVG(P,udsnit(P.stop[0]),0,'q','',1000).svg").lower(),"kortstil "+t)
    q("[data-farve=vand]").fill("#123456"); v(); ok("#123456" in g.evaluate("kortSVG(P,udsnit(P.stop[0]),0,'q','',1000).svg"),"egen farve"); q("#farvenul").click(); ok(P()["kort"]["farver"]=={},"nulstil farver")
    for t in("bogstav","naal","punkt","tal"): q("#mark").select_option(t); ok(P()["kort"]["mark"]==t,"markør "+t)
    g.evaluate("P.kort.mark='bogstav'"); ok(">C</label>" in g.evaluate("fortælling(P,{metode:'klik'})"),"bogstaver også i bjælken"); g.evaluate("P.kort.mark='tal'"); q("#mstr").select_option("1.25"); q("#mstr").select_option("1")
    # tegnet rute på ét stop
    q("[data-fane=fort]").click(); q("#stopliste button").nth(1).click(); q("#f-vej").select_option("manuel"); ok("ikke tegnet endnu" in q("#felter").inner_text(),"tegnet rute mangler"); q("#tegnrute").click(); k=q("#kort").bounding_box(); kl(500,100); kl(480,200); q("#tfaerdig").click(); v(); x=P(); ok(len(x["stop"][1]["bane"])==2 and "indtegnet af redaktionen" in g.evaluate("rutenote(P)"),"tegnet rute",x["stop"][1]["bane"]); q("#rydrute").click(); ok(P()["stop"][1]["bane"]==[],"ryd rute"); q("#f-vej").select_option("")
    # ---------- sløring: koden må være nøjagtig den samme, uanset hvor i cirklen det rigtige sted ligger ----------
    q("#stopliste button").nth(0).click(); q("#find").fill("Algade 12 Vordingborg"); v(); g.keyboard.press("Enter"); v(); q("#msg button").click(); v(); q("#f-adresse").fill("Algade 12, Vordingborg"); q("#f-sted").fill("Vordingborg"); v(500)
    for n_,rad in(("s500",500),("s2000",2000),("s1000",1000)):
        q("#f-praec").select_option(n_); v(); s=P()["stop"][0]; d=(s["forskyd"][0]**2+s["forskyd"][1]**2)**.5; ok(0<d<=rad*.8+1 and d<rad,"stedet ligger inde i cirklen "+n_,d)
    for ty in("lige","bil","bue"):
        for m_ in("klik","fold","statisk"):
            x=g.evaluate("([t,m])=>{P.rute.type=t;let a=fortælling(P,{metode:m,p:'ksens'}),Q=udenPræcise(P),b=fortælling(Q,{metode:m,p:'ksens'}),R=structuredClone(P),s=R.stop[0],[x,y]=vist(s),[lo,la]=PROJ.tilbage([x+600,y-200]);s.lon=lo;s.lat=la;let[u,v]=xy(s);s.forskyd=[x-u,y-v];s.adresse='Et helt andet sted 7';let c=fortælling(R,{metode:m,p:'ksens'});return[a===b,a===c,a.includes('Algade'),a.length]}",[ty,m_]); ok(x[0] and x[1] and not x[2],f"sløring røber intet: {ty}, {m_}",x)
    x=g.evaluate("(()=>{P.rute.type='lige';let s=P.stop[0],a=s.forskyd.join();s.praec='s2000';sikrForskydning(s,P.stop);let b=s.forskyd.join();s.praec='s1000';sikrForskydning(s,P.stop);let t=nytStop({...structuredClone(s),id:'nytnytny',forskyd:null});sikrForskydning(t,P.stop);return[a===b,s.forskyd.join()===t.forskyd.join()]})()"); ok(x==[True,True],"samme forskydning genbruges, så udgivelser ikke kan sammenlignes",x)
    q("#f-tekst").fill("Det skete i Algade."); v(500); ok(any("står i teksten" in t for t in g.evaluate("mangler(P).fejl.map(x=>x.t)")),"vejnavn i teksten ved sløret stop er en fejl"); q("#f-tekst").fill("Det skete i byen."); v(500)
    ok(g.evaluate("(()=>{P.stop[0].midte=PROJ.tilbage(xy(P.stop[0]));let u=udsnit(P.stop[0]),v=vist(P.stop[0]);P.stop[0].midte=null;return u.x===v[0]&&u.y===v[1]})()"),"et valgt udsnit kan ikke røbe stedet"); g.screenshot(path=SK/"sloeret.png",full_page=True)
    la=P()["stop"][0]["lat"]; q("#mere summary").click(); q("#gem").click()
    with g.expect_download() as d: q("#dlg button").nth(0).click()
    d.value.save_as(SK/"uden.json"); t=(SK/"uden.json").read_text(); ok(str(la) not in t and "Algade" not in t,"projektfil uden præcise steder"); q("#mere summary").click(); q("#gem").click()
    with g.expect_download() as d: q("#dlg button").nth(1).click()
    d.value.save_as(SK/"med.json"); ok(str(la) in (SK/"med.json").read_text(),"projektfil med præcise steder"); før=P(); g.set_input_files("#fil",str(SK/"med.json")); v(400); nu=P(); [t.pop("id") for t in(*før["tegn"],*nu["tegn"])]; ok(nu==før,"projekt med ruter, tegninger og sløring er ens efter gem og åbn",[(k,før[k],P()[k]) for k in før if før[k]!=P()[k]])
    # import
    (SK/"a.gpx").write_text('<?xml version="1.0"?><gpx xmlns="http://www.topografix.com/GPX/1/1"><wpt lat="55.23" lon="11.76"><name>Start</name></wpt><trk><name>Tur</name><trkseg><trkpt lat="55.23" lon="11.76"><time>2026-12-31T10:00:00Z</time></trkpt><trkpt lat="55.22" lon="11.75"/><trkpt lat="55.20" lon="11.74"/></trkseg></trk></gpx>')
    (SK/"a.kml").write_text('<kml xmlns="http://www.opengis.net/kml/2.2"><Document><Placemark><name>Sted</name><description><![CDATA[<b>Hej</b><script>1</script>]]></description><Point><coordinates>11.9,55.1,0</coordinates></Point></Placemark><Placemark><name>Flade</name><Polygon><outerBoundaryIs><LinearRing><coordinates>11.7,55.2 11.8,55.2 11.8,55.25 11.7,55.2</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark></Document></kml>')
    (SK/"a.geojson").write_text(json.dumps(dict(type="FeatureCollection",features=[dict(type="Feature",properties=dict(navn="P"),geometry=dict(type="Point",coordinates=[11.5,55.3])),dict(type="Feature",properties={},geometry=dict(type="LineString",coordinates=[[11.5,55.3],[11.6,55.35]])),dict(type="Feature",properties={},geometry=dict(type="Point",coordinates=[2.3,48.8]))])))
    (SK/"a.csv").write_text('\ufeffSted;Rubrik;Tekst;Adresse;Breddegrad;Længdegrad;Dato;Klokkeslæt\n"Havnen; syd";Første;"Linje 1\nLinje ""2""";;55,2253;11,7558;31.12.2026;14.30\nTorvet;Anden;Tekst;Algade 12, Vordingborg;;;;\nUkendt;Tredje;x;;;;;\n',"utf-8")
    def imp(f): q("#mere summary").click(); q("#nyt").click(); v(100); g.set_input_files("#geofil",str(SK/f)); v(500); return P()
    x=imp("a.gpx"); ok(len(x["stop"])==1 and x["stop"][0]["sted"]=="Start" and len(x["tegn"])==1 and "2026-12-31T" not in json.dumps(x),"GPX",q("#msg").inner_text()); ok("hvor nogen bor" in q("#msg").inner_text(),"advarsel om spor")
    x=imp("a.kml"); ok(len(x["stop"])==1 and "Hej" in x["stop"][0]["tekst"] and "<" not in x["stop"][0]["tekst"] and x["tegn"][0]["t"]=="område" and len(x["tegn"][0]["l"])==3,"KML",x["stop"]); x=imp("a.geojson"); ok(len(x["stop"])==2 and x["stop"][1]["lat"] is None and len(x["tegn"])==1,"GeoJSON, sted uden for Danmark placeres ikke",x["stop"])
    x=imp("a.csv"); a=x["stop"]; ok(len(a)==3 and a[0]["sted"]=="Havnen; syd" and abs(a[0]["lat"]-55.2253)<1e-6 and a[0]["dato"]=="2026-12-31" and a[0]["tid"]=="14:30" and 'Linje "2"' in a[0]["tekst"] and a[1]["lat"] and a[2]["lat"] is None,"CSV",a); ok("1 er fundet ud fra" in q("#msg").inner_text() and "1 mangler" in q("#msg").inner_text(),"CSV-besked",q("#msg").inner_text())
    (SK/"b.gpx").write_text("<gpx><wpt"); imp("b.gpx"); ok("ikke gyldig" in q("#msg").inner_text(),"ødelagt fil afvises")
    # resten af landet, og projekter fra 0.2
    q("#tilfoej").click(); q("#find").fill("Skagen"); v(); g.keyboard.press("Enter"); v(); s=P()["stop"][0]; ok(57.6<s["lat"]<57.8,"by uden for området",s); ok("GeoNames" in g.evaluate("fortælling(P,{metode:'klik'})"),"GeoNames krediteres")
    x=g.evaluate("(()=>{let a=læsProjekt({app:'KORTSPOR',v:1,stop:[{sted:'A',lat:55.2,lon:11.7}],kort:{linje:false}}),b=læsProjekt({app:'KORTSPOR',v:1,stop:[],kort:{linje:true}});return[a.rute.type,b.rute.type,a.stop[0].praec]})()"); ok(x==["ingen","lige","praecis"],"projekter fra version 0.2 kan åbnes",x)
    # ---------- etape 4: medier ----------
    import io, base64, zipfile; from PIL import Image
    def bil(n_,w,h_,fmt="JPEG"):
        i=Image.new("RGB",(w,h_),(40,90,140)); i.paste((230,40,40),(0,0,w//2,h_)); i.paste((250,220,40),(w*3//4,0,w,h_//4)); e_=Image.Exif(); e_[0x010e]="HEMMELIGTSTED"; i.save(SK/n_,fmt,exif=e_); return str(SK/n_)
    A=bil("a.jpg",1600,1000); B=bil("b.png",900,1400,"PNG"); C=bil("c.webp",500,500,"WEBP"); (SK/"d.heic").write_bytes(b"x"); c.route("https://medier.example/**",lambda ro:ro.fulfill(path=A,content_type="image/jpeg"))
    q("#mere summary").click(); q("#demo").click(); v(); q("#stopliste button").nth(0).click(); q("#tilmedier").click(); ok(q("[data-fane=medier]").get_attribute("aria-selected")=="true" and q("#kortboks").is_hidden(),"Tilføj billeder fører til Medier")
    g.set_input_files("#bfil",[A,B,C]); vent("P.stop[0].billeder.length===3"); v(500); ok(q(".bkort article").count()==3,"upload af JPEG, PNG og WebP"); g.set_input_files("#bfil",[str(SK/"d.heic")]); v(300); ok("HEIC" in q("#msg").inner_text(),"HEIC giver besked")
    def kode(m_="klik"): return g.evaluate("async m=>{await forbered(P);return fortælling(P,{metode:m,p:'ksmm'})}",m_)
    def imgs(k_): return [Image.open(io.BytesIO(base64.b64decode(x))) for x in re.findall(r'src="data:image/\w+;base64,([^"]+)"',k_)]
    k_=kode(); I=imgs(k_); ok([i.size for i in I]==[(900,563),(900,1400),(500,500)],"billeder skaleres til valgt bredde",[i.size for i in I]); ok(all(b"HEMMELIG" not in base64.b64decode(x) for x in re.findall(r'base64,([^"]+)"',k_)) and "HEMMELIG" not in g.evaluate("[...MEDIE.values()].map(m=>atob(m.d.split(',')[1])).join()"),"EXIF er fjernet")
    a=q(".bkort article").nth(0); a.locator("[data-b=format]").select_option("1:1"); v(400); m_=imgs(kode())[0]; ok(m_.size==(900,900),"beskæring til kvadrat",m_.size); x0=m_.convert("RGB").getpixel((880,450)); a.locator(".bv").focus()
    for _ in range(12): g.keyboard.press("ArrowLeft")
    v(500); m_=imgs(kode())[0].convert("RGB"); ok(m_.getpixel((700,450))[0]>200 and x0[2]>110,"fokuspunkt flytter beskæringen",(x0,m_.getpixel((700,450)))); bb=a.locator(".bv").bounding_box(); g.mouse.click(bb["x"]+bb["width"]*.95,bb["y"]+bb["height"]*.05); v(400); ok(P()["stop"][0]["billeder"][0]["fokus"][0]>.9,"klik sætter fokuspunkt"); a.locator("[data-b=zoom]").fill("3"); v(400); m_=imgs(kode())[0].convert("RGB"); px_=m_.getpixel((m_.width*2//3,m_.height//4)); ok(px_[0]>220 and px_[1]>190,"zoom beskærer tættere",px_)
    a.locator("[data-b=tekst]").fill("Havnen *i dag* <b>"); a.locator("[data-b=foto]").fill("Ane Andersen"); a.locator("[data-b=alt]").fill('Kaj med "skibe"'); v(600); k_=kode(); ok('alt="Kaj med &quot;skibe&quot;"' in k_ and "Havnen <em>i dag</em> &lt;b&gt; Foto: Ane Andersen</figcaption>" in k_,"billedtekst, fotograf og alternativ tekst")
    t_=g.evaluate("mangler(P).adv.map(x=>x.t)"); ok(sum("mangler fotograf" in x for x in t_)==2 and sum("alternativ tekst" in x for x in t_)==2,"kontrol af kreditering og alternativ tekst",t_)
    a.locator("[data-bk=ned]").click(); ok(P()["stop"][0]["billeder"][1]["foto"]=="Ane Andersen","flyt billede"); q(".bkort article").nth(2).locator("[data-bk=slet]").click(); ok(len(P()["stop"][0]["billeder"])==2,"fjern billede"); q("#msg button").click(); v(); ok(len(P()["stop"][0]["billeder"])==3,"fortryd fjernelse")
    q("#burl").fill("http://usikker.example/a.jpg"); q("#burlk").click(); ok("https://" in q("#msg").inner_text() and len(P()["stop"][0]["billeder"])==3,"http-adresse afvises"); q("#burl").fill("https://medier.example/x.jpg"); q("#burlk").click(); v(300); ok('src="https://medier.example/x.jpg"' in kode(),"billede fra adresse"); ok(any("hentes fra medier.example" in x for x in g.evaluate("async()=>{await forbered(P);return kontrol(fortælling(P,{metode:'klik'}),P).adv}")),"kontrol oplyser ekstern server")
    q("#f-video").fill("https://medier.example/v.mp4"); q("#f-lyd").fill("https://medier.example/l.mp3"); v(500); k_=kode(); ok("<video controls" in k_ and "<audio controls" in k_ and "autoplay" not in k_,"video og lyd"); q("#f-video").fill("https://www.youtube.com/watch?v=abcdefghijk"); v(500); k_=kode(); ok("<iframe" not in k_ and "Se videoen på YouTube" in k_,"YouTube er et link som standard"); q(".bi summary").click(); q("#memb").check(); v(300); ok("youtube-nocookie.com/embed/abcdefghijk" in kode() and "<iframe" not in g.evaluate("fortælling(P,{metode:'klik',iframe:true})"),"YouTube-afspiller kan vælges"); q("#memb").uncheck(); q("#f-video").fill(""); q("#f-lyd").fill("")
    n0=len(kode()); q("#mbr").select_option("600"); v(600); ok(max(i.size[0] for i in imgs(kode()))==600 and len(kode())<n0,"mindre bredde"); q("#mty").select_option("image/webp"); v(600); ok("data:image/webp" in kode(),"WebP"); q("#mkv").select_option("60"); v(400); q("#mfo").select_option("4:3"); q("#malle").click(); v(600); ok(all(abs(i.width/i.height-4/3)<.02 for i in imgs(kode())),"format på alle billeder"); g.screenshot(path=SK/"medier.png",full_page=True)
    q("#introknap").click(); g.set_input_files("#bfil",[A]); vent("P.billeder.length===1"); v(400); ok(kode().index("<img")<kode().index("Seks stop fra byen"),"forsidebillede i introduktionen")
    # gemning, projektfil og ekstern mappe
    v(900); før=P(); aabn(); v(400); ok(P()==før and len(imgs(kode()))==4,"billeder findes efter genindlæsning"); q("#mere summary").click()
    with g.expect_download() as d: q("#gem").click()
    d.value.save_as(SK/"m.json"); t_=json.loads((SK/"m.json").read_text()); ok(len(t_["medier"])==4,"billeder ligger i projektfilen"); k0=kode(); g.evaluate("MEDIE.clear();FÆRDIG.clear()"); g.set_input_files("#fil",str(SK/"m.json")); v(900); ok(kode()==k0,"fortællingen er ens efter åbning af projektfil")
    i_=next(iter(t_["medier"])); t_["medier"][i_]["d"]='data:image/svg+xml;base64,PHN2Zz4=" onerror="x'; (SK/"ond.json").write_text(json.dumps(t_)); g.evaluate("MEDIE.clear();FÆRDIG.clear()"); g.set_input_files("#fil",str(SK/"ond.json")); v(700); ok("onerror" not in kode() and any("mangler i browseren" in x for x in g.evaluate("mangler(P).fejl.map(x=>x.t)")),"ugyldige billeddata i en projektfil afvises"); g.set_input_files("#fil",str(SK/"m.json")); v(700)
    q("[data-fane=eks]").click(); v(900); ok("Heraf billeder" in q("#eks").inner_text(),"billedernes størrelse vises"); q("[name=bm][value=ekstern]").check(); v(700); ok("adressen på mappen mangler" in q("#eks").inner_text(),"mangler mappe"); q("#mappe").fill("https://medier.example/billeder"); q("#mappe").press("Tab"); v(800); k_=q("#kode").input_value(); ok("data:image" not in k_ and "https://medier.example/billeder/kortspor-1.webp" in k_,"eksterne billedreferencer")
    with g.expect_download() as d: q("#bzip").click()
    d.value.save_as(SK/"b.zip"); z_=zipfile.ZipFile(SK/"b.zip"); N_=z_.namelist(); ok(z_.testzip() is None and len(N_)==4 and all(("billeder/"+x) in k_ for x in N_) and Image.open(io.BytesIO(z_.read(N_[0]))).size[0]==600,"ZIP passer til koden",N_); q("[name=bm][value=data]").check(); v(500)
    # ---------- udseende og læserformer ----------
    q("[data-fane=ud]").click(); v(900)
    for sk_ in("nyhed","breaking","reportage","historisk","minimal","moerk","sj"): q(f"[data-skab={sk_}]").click(); v(100); x=g.evaluate("(()=>{let U=udseendeAf(P);return[kontrast(U.tekst,U.bund),kontrast(U.dæmp,U.bund),kontrast(U.dæmp,U.flade),kontrast(U.påKnap,U.knap),kontrast(U.påAcc,U.accent),kontrast(U.tekst,U.boks),kontrast(U.tekst,U.hov),kontrast(U.accent,U.bar)]})()"); ok(min(x[:7])>=4.5 and x[7]>=1.5,"kontrast i skabelon "+sk_,x); ok(q(f"[data-skab={sk_}]").get_attribute("aria-pressed")=="true" and not g.evaluate("mangler(P).fejl.filter(x=>x.u).length"),"skabelon "+sk_)
    for s_,o_ in(("skrift","georgia"),("str","1.2"),("rub","1.4"),("luft","luftig"),("hjoerne","16"),("korth","640"),("kilde","slut")): k0=kode(); q("#u-"+s_).select_option(o_); v(60); ok(kode()!=k0 or s_=="kilde","udseende "+s_)
    ok('viewBox="0 0 1280 640"' in kode(),"kortets format"); q("#umaks").fill("640"); q("#umaks").press("Tab"); ok("max-width:640px" in kode(),"største bredde"); q("#u-skrift").select_option("egen"); q("#uegen").fill("Publico; } body{display:none}"); q("#uegen").press("Tab"); v(); ok("font-family:Publico  bodydisplaynone,sans-serif" in kode(),"egen skrift renses",kode()[:600]); q("#u-skrift").select_option("arv"); ok("font-family:" not in kode().split("}")[0],"avisens egen skrift")
    g.evaluate("P.stop[0].kilde='Politiet';P.kilde='Kommunen'"); ok("Kilder: Kommunen. Næstved Havn: Politiet" in kode() and kode().count("Politiet")==1,"kilder samlet til sidst"); q("[data-uc=numre]").uncheck(); ok('class="ksmmn"' not in kode() and 'class="ksmmg"' in kode(),"numre fra"); q("[data-uc=nav]").uncheck(); ok(any("Både numre" in x for x in g.evaluate("mangler(P).fejl.map(x=>x.t)")),"fejl, hvis al navigation er fra"); q("[data-hurtig='#007365']").click(); q("[data-bund='#ffffff']").click(); ok("#007365" in kode() and P()["ud"]["bund"]=="#ffffff","hurtige farver")
    q("[data-uf=tekst]").fill("#dddddd"); v(300); ok("for lavt" in q("#ukon").inner_text() and any("lav kontrast" in x for x in g.evaluate("mangler(P).fejl.map(x=>x.t)")),"lav kontrast fanges"); g.evaluate("P.ud={...UDSTD};commit();felter()"); v(900); ok(q("#udscene iframe").count()==1,"visning under Udseende"); g.screenshot(path=SK/"udseende.png",full_page=True)
    # skabeloner: opstilling for sig, farver for sig
    OK_={}
    for o_ in("linje","bjaelke","felt","spor"):
        q(f"[data-opst={o_}]").click(); v(60); ok(q(f"[data-opst={o_}]").get_attribute("aria-pressed")=="true" and P()["ud"]["skab"]==o_ and q("[data-uf=bar]").count()==(o_=="bjaelke"),"skabelon vælges: "+o_); OK_[o_]=g.evaluate("fortælling(P,{metode:'klik',p:'kso'})")
        x=g.evaluate("""Object.entries(SKAB).map(([n,v])=>{let U=udseendeAf({ud:{...UDSTD,...v.u,skab:P.ud.skab}}),b=P.ud.skab;return[n,kontrast(U.tekst,U.boks),kontrast(U.dæmp,U.bund),b==='felt'?kontrast(U.dæmp,U.boks):9,b==='felt'?kontrast(U.tekst,blend(U.tekst,U.bund,.18)):9,b==='bjaelke'?kontrast(U.påBar,U.bar):9]})"""); ok(all(min(y[1:])>=4.5 for y in x),"kontrast i alle farvetemaer: "+o_,x)
    TLF={};TLFI={}
    for f_ in "abdef":
        for o_ in(("spor","linje","bjaelke","felt") if f_=="a" else("spor","felt")):
            TLF[f_,o_],TLFI[f_,o_]=g.evaluate("""async([f,o])=>{let Q=structuredClone(P);Q.form=f;Q.ud.skab=o;Q.stop[0].tekst='Lang tekst om stedet og det, der skete her i løbet af dagen. '.repeat(12);await forbered(Q);let k=fortælling(Q,{metode:'klik',p:'kst'}),s=helSide('T',fortælling(Q,{metode:'klik',iframe:true,p:'kst'}),true,Q.ud.bund);return[k,iframeKode('T',s,{smal:await målHøjde(s,360),bred:await målHøjde(s,700),skaerm:true})]}""",[f_,o_])
    q("[data-opst=linje]").click(); q("[data-skab=nyhed]").click(); ok(P()["ud"]["skab"]=="linje","farvetemaet lader skabelonen stå"); q("[data-skab=sj]").click(); q("[data-opst=spor]").click()
    x=g.evaluate("(()=>{let Q=structuredClone(P);delete Q.ud.skab;let a=læsProjekt(Q).ud.skab;Q.ud.skab='x}';return[a,læsProjekt(Q).ud.skab]})()"); ok(x==["spor","spor"],"ældre projekter får skabelonen Spor",x)
    g.evaluate("P.stop.forEach((s,i)=>{s.dato='2026-12-30';s.tid='1'+i+':30'});commit()"); ok(not [x for x in g.evaluate("mangler(P).adv.map(x=>x.t)") if "tid" in x],"tidslinje i orden"); g.evaluate("P.form='e';P.stop[2].tid='09:00'"); ok(any("Stop 3 ligger før stop 2" in x for x in g.evaluate("mangler(P).adv.map(x=>x.t)")),"forkert tidsfølge fanges"); g.evaluate("P.stop[2].tid='12:30'")
    LF={}
    for f_ in "abdefc":
        for m_ in(("statisk",) if f_=="c" else("klik","fold")): LF[f_,m_]=g.evaluate("async([f,m])=>{P.form=f;await forbered(P);return fortælling(P,{metode:m,p:'ksf'+f})}",[f_,m_])
        x=g.evaluate("([f])=>{let a=P.stop[1];a.praec='s1000';a.forskyd=null;sikrForskydning(a,P.stop);let r=['klik','fold'].map(m=>fortælling(P,{metode:m,p:'ksens'})===fortælling(udenPræcise(P),{metode:m,p:'ksens'}));a.praec='praecis';return r}",[f_]); ok(x==[True,True],"sløring røber intet i læserform "+f_)
    x=g.evaluate("(()=>{P.form='f';let d=new DOMParser().parseFromString(fortælling(P,{metode:'klik',p:'ksf'}),'text/html'),r=[];for(let i=1;i<7;i++){let m=[...d.querySelectorAll('.ksfp'+i+' svg g[transform^=\"translate\"]')].at(-1).getAttribute('transform').match(/translate\\((\\d+)/);r.push(+m[1]/1280)}return r})()"); ok(all(.2<a<.4 for a in x),"tekstboksen dækker ikke markøren",x)
    ok(LF["d","klik"].count('class="ksfdki"')==1 and len(LF["d","klik"])<len(LF["a","klik"])-4e4,"oversigtskortet har kun ét kort"); g.evaluate("P.form='a'")
    # demo og eksempler
    q("#mere summary").click(); q("#demo").click(); v(); ok(len(P()["stop"])==6,"hent demonstrationen"); demo=P(); (EX/"demoprojekt.kortspor.json").write_text(json.dumps(demo,ensure_ascii=False,indent=1),"utf-8")
    q("[data-fane=eks]").click(); v(800); KODE={}
    def hentkode(navn): v(900); q("#k1").click(); v(150); KODE[navn]=klip(); ok(KODE[navn]==q("#kode").input_value() and "ro" not in q("#eks ul.k").inner_html().split('class="')[1:][0][:2],navn+": kopieret og uden fejl",q("#eks ul.k").inner_text())
    hentkode("1-klik"); q("[data-m=fold]").click(); hentkode("2-fold-ud"); q("[data-m=klik]").click(); q("#ifr").check(); hentkode("4-iframe"); q("#ifr").uncheck()
    for i,e in(("k2",".txt"),("k3",".html"),("k4",".json")):
        v(700)
        with g.expect_download() as d: q("#"+i).click()
        ok(d.value.suggested_filename.endswith(e),"gem "+e)
        if i=="k3": d.value.save_as(EX/"fortaelling.html")
    q("[data-fane=kort]").click(); q("[data-form=b]").click(); q("[data-fane=eks]").click(); hentkode("kort-oeverst"); q("[data-fane=kort]").click(); q("[data-form=c]").click(); q("[data-fane=eks]").click(); hentkode("3-statisk")
    q("[data-fane=kort]").click(); q("[data-form=a]").click(); q("#kopier").click(); v(700); ok(klip().startswith("<section id=") and "kopieret" in q("#msg").inner_text(),"orange knap kopierer")
    for navn in("1-klik","2-fold-ud","3-statisk","4-iframe"): (EX/f"{navn}.txt").write_text(KODE[navn],"utf-8")
    print({a:round(len(b.encode())/1000) for a,b in KODE.items()},"kB")
    # læservisning
    q("[data-fane=laes]").click(); v(900)
    for w in("375","768","600","700","800","fuld"): q(f"[data-b='{w}']").click(); v(700); ok(w=="fuld" or q(".scene iframe").bounding_box()["width"]==int(w),"visning "+w); w=="375" and (ok(abs(q(".scene iframe").bounding_box()["height"]-g.evaluate("document.querySelector('.scene iframe').contentDocument.querySelector('section').offsetHeight"))<4,"visningen på telefon har ingen tom plads under fortællingen"),q(".scene iframe").screenshot(path=SK/"laes-375.png"))
    fr=g.frame_locator(".scene iframe"); fr.locator("[class$=p0] [class$=g] label").click(); v(); ok(fr.locator("h3").first.is_visible(),"læservisningen kan klikkes uden scripts"); q("#egen").fill("500"); q("#egen").press("Tab"); v(700); ok(q(".scene iframe").bounding_box()["width"]==500,"egen bredde"); q("#ucss").check(); v(700); ok(fr.locator("h3").count()==6 and fr.locator("h3").last.is_visible(),"uden CSS vises alt")
    ok(not net,"intet sendes eller hentes fra nettet",net); ok(not js,"ingen fejl i konsollen",js)
    for w in(320,375,430,600,768,900):
        g.set_viewport_size(dict(width=w,height=800))
        for f_ in("fort","kort","medier","ud","laes","eks"):
            q(f"[data-fane={f_}]").click(); v(500); ud=g.evaluate("[...document.querySelectorAll('button,input,select,textarea,summary')].filter(e=>e.checkVisibility()&&!e.closest('#stopliste,#pins,#zoom,.scene,.sr,#slip')).filter(e=>{let r=e.getBoundingClientRect();return r.width&&(r.left<-1||r.right>innerWidth+1)}).map(e=>e.id||e.textContent)"); ok(g.evaluate("document.documentElement.scrollWidth<=innerWidth") and not ud,f"mobil {w} {f_}: alt er inden for skærmen",ud)
            if w==375: g.screenshot(path=SK/f"mobil-{f_}.png",full_page=f_!="laes")
        g.evaluate("scrollTo(0,0)"); q("#mere summary").click(); r_=q("#meremenu").bounding_box(); ok(r_["x"]>=0 and r_["x"]+r_["width"]<=w and r_["y"]+r_["height"]<=800,f"mobil {w}: menuen Mere kan ses helt",r_); w==375 and g.screenshot(path=SK/"mobil-mere.png"); q("#mere summary").click()
    # fingre på telefon: træk, knib, placér og træk markør
    c4=b.new_context(viewport=dict(width=390,height=780),has_touch=True,is_mobile=True,device_scale_factor=2); t_=c4.new_page(); t_.goto((R/"index.html").as_uri()); t_.wait_for_selector("body[data-klar]",timeout=30000); t_.wait_for_timeout(300); cdp=c4.new_cdp_session(t_)
    t_.locator("#kort").scroll_into_view_if_needed(); k=t_.locator("#kort").bounding_box(); X,Y=k["x"]+k["width"]/2,k["y"]+k["height"]/2
    def fing(ty,*p): cdp.send("Input.dispatchTouchEvent",dict(type=ty,touchPoints=[dict(x=a,y=c_,id=i) for i,(a,c_) in enumerate(p)])); t_.wait_for_timeout(30)
    V0=t_.evaluate("({...V})"); fing("touchStart",(X+60,Y+70)); fing("touchMove",(X+30,Y+60)); fing("touchMove",(X,Y+50)); fing("touchEnd"); V1=t_.evaluate("({...V})"); ok(V1["x"]>V0["x"],"finger flytter kortet")
    fing("touchStart",(X-30,Y+60),(X+30,Y+60)); fing("touchMove",(X-60,Y+60),(X+60,Y+60)); fing("touchMove",(X-80,Y+60),(X+80,Y+60)); fing("touchEnd"); ok(t_.evaluate("V.u")<V1["u"]*.6,"to fingre zoomer")
    t_.locator("#stopliste button").nth(0).tap(); t_.wait_for_timeout(300); t_.locator("#kort").scroll_into_view_if_needed(); k=t_.locator(".pin.akt").bounding_box(); a=t_.evaluate("P.stop[0].lon"); X,Y=k["x"]+17,k["y"]+17; fing("touchStart",(X,Y)); fing("touchMove",(X+20,Y)); fing("touchMove",(X+50,Y)); fing("touchEnd"); ok(t_.evaluate("P.stop[0].lon")>a,"finger flytter markør"); t_.locator("#placer").tap(); k=t_.locator("#kort").bounding_box(); a=t_.evaluate("P.stop[0].lon"); t_.touchscreen.tap(k["x"]+60,k["y"]+150); t_.wait_for_timeout(200); ok(t_.evaluate("P.stop[0].lon")<a,"tryk placerer stoppet"); g.set_viewport_size(dict(width=375,height=800))
    # ---------- den færdige kode, JavaScript slået fra ----------
    c2=b.new_context(java_script_enabled=False); h=c2.new_page(); e=h.evaluate
    # telefon: numre, kort og knapper er på skærmen samtidig, også med billede og lang tekst
    for (f_,o_),k in TLF.items():
        for w,hh in((320,500),(375,553),(390,664),(430,760)):
            h.set_viewport_size(dict(width=w,height=hh)); h.set_content('<body style="margin:0">'+k); s_="#kst"; h.locator(f".kstp0 .kstg label").click(); h.wait_for_timeout(300)
            x=e("""()=>{let R=x=>x.getBoundingClientRect(),s=R(document.querySelector('#kst')),p=document.querySelector('.kstp1'),c=p.querySelector('.kstsc'),g=R(p.querySelector('.kstg')),k=R(p.querySelector('.kstk')||document.querySelector('.kstk')),b=R(c);return{h:s.height,g:s.bottom-g.bottom,ind:g.top-b.bottom,t:b.height,rul:c.scrollHeight-c.clientHeight,k:k.height,top:k.top-s.top}}"""); mx=max(440,min(760,.92*hh))+3
            ok(x["h"]<=mx and x["g"]>=0 and x["ind"]>=-1 and x["t"]>=60 and x["rul"]>100 and x["top"]>=0,f"telefon {w}x{hh} {f_} {o_}: det hele er på skærmen",x)
            e("()=>{let c=document.querySelector('.kstp1 .kstsc');c.scrollTop=1e5}"); ok(e("()=>{let c=document.querySelector('.kstp1 .kstsc'),l=c.lastElementChild.getBoundingClientRect(),b=c.getBoundingClientRect();return l.bottom<=b.bottom+1}"),f"telefon {w}x{hh} {f_} {o_}: teksten kan rulles til ende"); e("()=>{document.querySelector('.kstp1 .kstsc').scrollTop=0}")
            if w==390: h.screenshot(path=SK/f"tlf-{f_}-{o_}.png")
        for w,hh in((375,664),(644,800),(700,700),(800,900),(1000,900)):
            h.set_viewport_size(dict(width=w,height=hh)); h.set_content('<body style="margin:0">'+k); x=e("""()=>{let R=x=>x.getBoundingClientRect(),ud=[];for(let b of document.querySelectorAll('.kstk')){let K=R(b),mk=[...b.querySelectorAll('.kstm')].map(R).filter(m=>m.top<K.bottom&&m.bottom>K.top),q=R(b.querySelector('.kstq'));if(q.bottom>K.bottom+1||q.top<K.top||mk.some(m=>m.left<q.right&&m.right>q.left&&m.top<q.bottom&&m.bottom>q.top))ud.push([b.textContent.slice(0,30),q.top,K.top,K.bottom])}return ud}"""); ok(x==[],f"{w} {f_} {o_}: målestokken ligger frit i kortets kant",x)
            if w<640 or f_ not in "adf": continue
            x=e("""()=>{let R=x=>x.getBoundingClientRect(),s=R(document.querySelector('#kst')),ud=0,f=0;for(let u of document.querySelectorAll('.kstu')){ud=Math.max(ud,R(u).bottom-R(u.querySelector('.kstc')).bottom);let K=R(u.querySelector('.kstk')),b=R(u.querySelector('svg rect'));f=Math.max(f,b.top-K.top,K.bottom-b.bottom)}return{h:s.height,tom:ud,flade:f,g:Math.max(...[...document.querySelectorAll('.kstg')].map(x=>R(x).bottom))-s.bottom}}"""); ok(x["h"]<=min(580,.92*hh)+3 and x["tom"]<=(32 if w<700 else 14) and x["flade"]<=1 and x["g"]<0,f"{w} {f_} {o_}: kortet fylder kolonnen ud",x)
            h.locator(".kstp0 .kstg label").click(); h.wait_for_timeout(300); e("()=>{document.querySelector('.kstp1 .kstsc').scrollTop=1e5}"); ok(e("()=>{let c=document.querySelector('.kstp1 .kstsc'),l=c.lastElementChild.getBoundingClientRect(),b=c.getBoundingClientRect(),g=document.querySelector('.kstp1 .kstg').getBoundingClientRect();return l.bottom<=b.bottom+1&&b.bottom<=g.top+1}"),f"{w} {f_} {o_}: lang tekst ruller ved siden af kortet"); e("()=>{document.querySelector('.kstp1 .kstsc').scrollTop=0}"); h.screenshot(path=SK/f"bred-{f_}-{o_}-{w}.png")
        h.set_viewport_size(dict(width=375,height=664)); h.set_content('<body style="margin:0">'+k); x=e("()=>{let ud=[];for(let s of document.querySelectorAll('.kstk svg')){let R=x=>x.getBoundingClientRect(),m=[...s.querySelectorAll('.kstm')].map(R);for(let t of s.querySelectorAll('text.ksty')){let a=R(t);if(a.width&&m.some(b=>a.left<b.right-3&&a.right>b.left+3&&a.top<b.bottom-6&&a.bottom>b.top+6))ud.push(t.textContent)}}return ud}"); ok(x==[],f"telefon {f_} {o_}: ingen markør dækker et stednavn",x)
        h.set_viewport_size(dict(width=390,height=664)); h.set_content('<body style="margin:0">'+TLFI[f_,o_]); i_=h.frame_locator("iframe"); ok(abs(h.locator("iframe").bounding_box()["height"]-611)<3,f"telefon iframe {f_} {o_}: højde",h.locator("iframe").bounding_box()); i_.locator(".kstp0 .kstg label").click(); h.wait_for_timeout(300); y=i_.locator(".kstp1 .kstg label").last.bounding_box(); ok(y and y["y"]+y["height"]<=h.locator("iframe").bounding_box()["y"]+611,f"telefon iframe {f_} {o_}: knapperne kan ses",y); h.screenshot(path=SK/f"tlfi-{f_}-{o_}.png")
    for o_,k in OK_.items():
        for w in(320,375,700,1000):
            h.set_viewport_size(dict(width=w,height=900)); h.set_content('<body style="margin:0">'+k); h.locator(".ksop0 .kson label").nth(3).click(); ok(h.locator(".ksop3 h3").is_visible(),f"{o_} {w}: nummer 3 virker")
            x=e("(()=>{let l=[...document.querySelectorAll('.ksop3 .kson label')].map(x=>x.getBoundingClientRect()),s=document.querySelector('#kso');return{r:new Set(l.map(x=>Math.round(x.top))).size,b:Math.min(...l.map(x=>x.width)),h:Math.min(...l.map(x=>x.height)),u:s.scrollWidth-s.clientWidth}})()"); ok(x["r"]==1 and x["b"]>=24 and x["h"]>=24 and x["u"]<=0,f"{o_} {w}: numrene står på én linje",x)
            Y=e("[...document.querySelectorAll('.ksog')].map(x=>Math.round(x.getBoundingClientRect().bottom))"); ok(max(Y)-min(Y)<=1,f"{o_} {w}: knapperne ligger fast",Y); f_=lambda:e("getComputedStyle(document.querySelector('.ksop3 .ksoa span')).backgroundColor"); x=f_(); h.mouse.move(0,899); h.wait_for_timeout(350); ok(x==f_(),f"{o_} {w}: det valgte nummer beholder farven under musen",x); h.screenshot(path=SK/f"skab-{o_}-{w}.png",full_page=True)
    for navn,k in KODE.items():
        ok(not re.search(r'<script|\son\w+\s*=|javascript:|@import|url\(',k,re.I) and "\n" not in k,navn+": intet JavaScript, én linje"); ok(k.count("OpenStreetMap-bidragydere")>=7,navn+": kreditering")
    p=re.match(r'<section id="(\w+)"',KODE["1-klik"])[1]; syn=lambda:[h.locator(f".{p}p{i}").is_visible() for i in range(7)].index(True)
    TW='@layer base{[hidden]:where(:not([hidden="until-found"])){display:none!important}ol,ul{list-style:none}*,::before,::after{margin:0;padding:0;border:0 solid}img,svg,video{display:block;max-width:100%;height:auto}}'
    for (f_,m_),k_ in LF.items():
        a=f"ksf{f_}"
        for w in(320,700,1000):
            h.set_viewport_size(dict(width=w,height=900)); h.set_content(side(k_,w,TW)); ok(e("document.documentElement.scrollWidth<=innerWidth") and not re.search(r"<script|\son\w+\s*=|javascript:",k_,re.I),f"form {f_} {m_} {w}: ingen vandret rulning")
            if m_=="klik":
                Y=e("a=>[...document.querySelectorAll('.'+a+'g')].map(x=>Math.round(x.getBoundingClientRect().bottom))",a); ok(len(Y)==7 and max(Y)-min(Y)<=1,f"form {f_} {w}: Forrige og Næste ligger samme sted ved alle stop",Y)
                if f_=="e": h.locator(f".{a}ti3").click()
                elif f_=="d": h.locator(f".{a}do>.{a}u .{a}h3").click()
                else: h.locator(f".{a}p0 .{a}n label").nth(3).click()
                h.wait_for_timeout(300); x1=h.locator(f".{a}p3").is_visible() and not h.locator(f".{a}p0").is_visible(); h.locator(f".{a}p3 .{a}f").click(); h.wait_for_timeout(300); x2=h.locator(f".{a}p4").is_visible(); h.locator(f".{a}p4 .{a}g label").nth(0).click(); h.wait_for_timeout(300); ok(x1 and x2 and h.locator(f".{a}p3").is_visible(),f"form {f_} {w}: klik, Næste og Forrige",(x1,x2)); w!=1000 and h.locator("section").screenshot(path=SK/f"form-{f_}-{w}.png")
            elif m_=="fold": h.locator("summary").nth(2).click(); ok(h.locator("details[open]").count()==1,f"form {f_} fold {w}")
        u_=re.sub(r"<style>.*?</style>","",k_); h.set_content(side(u_)); ok((h.inner_text if m_!="fold" else h.text_content)("section").count("Ved turens ende")==1,f"form {f_} {m_}: kan læses uden CSS-blok")
    for w in(320,600,700,800,1000):
        h.set_viewport_size(dict(width=w,height=900)); h.set_content(side(KODE["1-klik"],w)); ok(e("document.documentElement.scrollWidth<=innerWidth"),f"klik {w}: ingen vandret rulning"); H=e(f"document.getElementById('{p}').offsetHeight"); res=[]
        for s,m in((f".{p}p0 .{p}g label",1),(f".{p}p1 .{p}f",2),(f".{p}p2 .{p}n label >> nth=6",6),(f".{p}p6 .{p}f",0),(f".{p}p0 .{p}h >> nth=4",5),(f".{p}p5 .{p}g label >> nth=0",4),(f".{p}p4 .{p}n label >> nth=0",0)): h.locator(s).click(); h.wait_for_timeout(300); res.append(syn()==m)
        ok(all(res),f"klik {w}: næste, numre, markører, forrige og oversigt",res); ok(e(f"document.getElementById('{p}').offsetHeight")==H,f"klik {w}: samme højde")
        if w in(320,700):
            for i in(0,3,5): h.locator(f".{p}r").nth(i).focus(); h.keyboard.press("Space"); h.wait_for_timeout(300); h.locator("section").screenshot(path=SK/f"klik-{w}-{i}.png")
    h.locator(f"#{p}-r0").focus(); h.keyboard.press("ArrowRight"); h.wait_for_timeout(300); ok(syn()==1,"tastatur")
    anden=KODE["1-klik"].replace(p,"ksanden"); h.set_viewport_size(dict(width=760,height=900)); h.set_content(side(KODE["1-klik"]+anden)); h.locator(f".{p}p0 .{p}n label").nth(3).click(); h.wait_for_timeout(300); ok(syn()==3 and h.locator(".ksandenp0").is_visible() and not h.locator(".ksandenp3").is_visible(),"to fortællinger på samme side")
    # Tailwind som på avisens side: !important i et @layer slår al anden CSS
    TW='@layer base{[hidden]:where(:not([hidden="until-found"])){display:none!important}ol,ul{list-style:none}*,::before,::after{margin:0;padding:0;border:0 solid}img,svg{display:block;vertical-align:middle}}@layer utilities{.prose ol>li::marker{color:red}}'
    for navn in("1-klik","kort-oeverst"):
        a=re.match(r'<section id="(\w+)"',KODE[navn])[1]; ok(not re.search(r'\shidden[\s>=]',KODE[navn]),navn+": bruger ikke hidden"); h.set_content(side('<div class="prose">'+KODE[navn]+'</div>',700,TW)); h.locator(f".{a}p0 .{a}n label").nth(3).click(); h.wait_for_timeout(300); x=h.locator(f".{a}p3").is_visible(); h.locator(f".{a}p3 .{a}f").click(); h.wait_for_timeout(300); y=h.locator(f".{a}p4").is_visible(); h.locator(f".{a}p4 .{a}n label").nth(0).click(); h.wait_for_timeout(300); h.locator(f".{a}p0 .{a}h").nth(1).click(); h.wait_for_timeout(300); ok(x and y and h.locator(f".{a}p2").is_visible(),navn+": bjælke, Næste og markører på side med Tailwind")
        h.locator(f".{a}p2 .{a}n label").nth(0).click(); h.wait_for_timeout(300); h.locator("section").screenshot(path=SK/f"tailwind-{navn}.png")
    h.set_content(side(KODE["1-klik"],700,OND)); h.locator(f".{p}p0 .{p}n label").nth(2).click(); h.wait_for_timeout(300); ok(syn()==2 and h.locator("section").bounding_box()["width"]>600,"aggressiv fremmed CSS"); h.locator("section").screenshot(path=SK/"ond.png")
    h.set_content(side(re.sub(r'<style>.*?</style>','',KODE["1-klik"]))); t=h.inner_text("section"); ok("Ved turens ende" in t and "Næste" not in t,"uden CSS-blok"); h.set_content(side(re.sub(r'<input[^>]*>','',KODE["1-klik"]))); ok(all(h.locator(f".{p}p{i}").is_visible() for i in range(7)) and not h.locator(f".{p}n").first.is_visible(),"uden radioknapper")
    for w in(360,700):
        h.set_viewport_size(dict(width=w,height=900)); h.set_content(side(KODE["4-iframe"],w)); h.wait_for_timeout(600); f=h.frames[-1]; d=h.locator("iframe").bounding_box()["height"]; ok(f.evaluate("document.documentElement.scrollHeight")<=d+1 and f.evaluate("document.querySelector('section').offsetHeight")>=d-1,f"iframe {w}: fylder præcis ud, ingen rulning",(d,f.evaluate("document.documentElement.scrollHeight"))); h.locator("iframe").screenshot(path=SK/f"iframe-{w}.png")
    h.set_viewport_size(dict(width=760,height=900)); h.set_content(side(KODE["2-fold-ud"])); h.locator("summary").nth(2).click(); ok(h.locator("details[open]").count()==1 and h.locator("details").nth(2).get_attribute("open") is not None,"fold ud: ét åbent ad gangen"); h.locator("section").screenshot(path=SK/"fold.png")
    h.set_content(side(KODE["kort-oeverst"])); h.locator("section").screenshot(path=SK/"oeverst.png"); h.set_content(side(KODE["3-statisk"])); h.locator("section").screenshot(path=SK/"statisk.png")
    b.close()
print(n-len(fejl),"bestået,",len(fejl),"fejlet"); sys.exit(bool(fejl))
