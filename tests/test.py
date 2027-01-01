"""Browsertest af værktøjet og den færdige kode. Skriver også filerne i eksempler/.
Brug: python3 tests/test.py [mappe til skærmbilleder]"""
import json, re, sys, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent; EX=R/"eksempler"; SK=Path(sys.argv[1] if len(sys.argv)>1 else tempfile.mkdtemp()); SK.mkdir(exist_ok=True)
fejl=[]; n=0
def ok(b,t,x=""):
    global n; n+=1
    if not b: fejl.append(t); print("FEJL",t,str(x)[:300])
OND="*{margin:3px;padding:2px;letter-spacing:1px} p,label,a,h2,h3,small{color:red;font:italic 30px serif;text-transform:uppercase;float:left} label,input{display:inline-block;width:100%} div{display:flex;border:2px solid blue} svg{width:20px;height:20px;max-width:30px} section{background:lime;padding:50px}"
side=lambda k,w=700,c="":f'<!doctype html><html lang=da><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{{margin:0 auto;max-width:{w}px}}{c}</style><div style="height:600px">Før</div>{k}<div style="height:900px">Efter</div>'
with sync_playwright() as pw:
    b=pw.chromium.launch(); c=b.new_context(viewport=dict(width=1400,height=1000),accept_downloads=True,locale="da-DK"); c.grant_permissions(["clipboard-read","clipboard-write"])
    net=[]; c.on("request",lambda r:net.append(r.url) if not r.url.startswith(("file:","data:","blob:","about:")) else None)
    g=c.new_page(); js=[]; g.on("pageerror",lambda e:js.append(str(e))); g.on("console",lambda m:js.append(m.text) if m.type=="error" else None)
    def aabn(): g.goto((R/"index.html").as_uri()); g.wait_for_selector("body[data-klar]",timeout=30000); g.wait_for_timeout(200)
    P=lambda:g.evaluate("JSON.parse(JSON.stringify(P))"); q=g.locator; v=lambda ms=250:g.wait_for_timeout(ms); klip=lambda:g.evaluate("navigator.clipboard.readText()")
    aabn(); ok(q("#stopliste li").count()==6 and q("#antal").inner_text()=="6","demo har seks stop")
    # præcision: frem og tilbage, og markørens plads i SVG
    ok(g.evaluate("(()=>{let m=0;for(let[a,b]of[[11.7558,55.2253],[8.1,57.5],[15,55.1],[12.5,55.7]]){let[x,y]=PROJ.tilbage(PROJ.frem([a,b]));m=Math.max(m,Math.abs(x-a),Math.abs(y-b))}return m})()")<2e-6,"projektion frem og tilbage")
    afv=g.evaluate("P.stop.map((s,i)=>{let u=udsnit(s),k=kortSVG(P,u,i,'q','',1000),p=k.pkt.find(q=>q.i===i),[x,y]=xy(s);return Math.hypot(u.x-u.b/2+p.x/100*u.b-x,u.y+500/1280*u.b-p.y/100*1000/1280*u.b-y)})"); ok(max(afv)<.1,"aktiv markør ligger rigtigt i alle udsnit",afv)
    ok(g.evaluate("(()=>{let b=1e9,[x,y]=xy(P.stop[4]);D.kl.forEach((k,i)=>{if(k<9){let[d]=afstand(i,x,y,b);if(d<b)b=d}});return b})()")<15,"Græshoppebroen ligger på vejen over broen")
    # nyt stop med søgning på adresse
    q("#introknap").click(); q("#tilfoej").click(); ok(q("#placer").get_attribute("aria-pressed")=="true" and "Mangler sted" in q("#stopliste").inner_text(),"nyt stop uden sted markeres")
    q("#find").fill("Algade 12 Vordingborg"); v(); ok("Algade 12" in q("#hits li").first.inner_text(),"adressesøgning",q("#hits").inner_text()); g.keyboard.press("Enter"); v()
    s=P()["stop"][6]; ok(s["sted"]=="Algade 12" and "Vordingborg" in s["adresse"] and 54.9<s["lat"]<55.1,"adresse placerer stoppet",s)
    for t,f in(("praesto","Præstø"),("Enø Kystvej","Enø Kystvej"),("55.2253, 11.7558","55.22530"),("https://www.google.com/maps/place/x/@55.2,11.7,15z/data=!3d55.2253!4d11.7558","55.22530"),("56.15, 10.21","56.15000"),("findesikke xyz","Ingen by")):
        q("#find").fill(t); v(150); ok(f in q("#hits").inner_text(),"søgning: "+t,q("#hits").inner_text()[:200])
    q("#find").fill("Præstø"); v(150); g.keyboard.press("ArrowDown"); g.keyboard.press("ArrowUp"); g.keyboard.press("Enter"); v(); ok(P()["stop"][6]["sted"]=="Algade 12" and abs(P()["stop"][6]["lat"]-s["lat"])<1e-9,"søgning flytter ikke et placeret stop"); q("#msg button").click(); v(); ok(55.1<P()["stop"][6]["lat"]<55.2,"Flyt stoppet hertil")
    # felter, formatering og løbende lagring
    q("#f-rubrik").fill("Ny rubrik <b>&"); q("#f-tekst").fill("Første afsnit"); q("#f-tekst").select_text(); q(".fm[data-for=f-tekst] [data-f='**']").click(); ok(q("#f-tekst").input_value()=="**Første afsnit**","fed"); q(".fm[data-for=f-tekst] [data-f='**']").click(); ok(q("#f-tekst").input_value()=="Første afsnit","fed fra igen")
    q(".fm[data-for=f-tekst] [data-f='p']").click(); ok(q("#f-tekst").input_value().startswith("- "),"punkter"); q("#f-tekst").fill("Se her"); q("#f-tekst").select_text(); q(".fm[data-for=f-tekst] [data-f='l']").click(); ok("[Se her](https://)"==q("#f-tekst").input_value(),"link"); q("#f-tekst").select_text(); q("#f-tekst").fill("kursiv"); q("#f-tekst").select_text(); q(".fm[data-for=f-tekst] [data-f='*']").click(); ok(q("#f-tekst").input_value()=="*kursiv*","kursiv")
    q("#f-dato").fill("2026-12-31"); q("#f-tid").fill("14:30"); q("#felter summary").click(); q("#f-link").fill("javascript:alert(1)"); q("#f-linktekst").click(); ok("ugyldigt" in q("#felter").inner_text(),"ugyldigt link afvises"); q("#f-citat").fill("Et citat"); q("#f-citatperson").fill("En person"); q("#f-fakta").fill("Fakta\n- et\n- to")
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
    for f in("linje","smaa","navne","jernbane","kommuner","maal"): a=P()["kort"][f]; q(f"[data-kort={f}]").click(); ok(P()["kort"][f]!=a,"kortvalg "+f); q("#fortryd").click(); v(60)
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
    for w in("375","768","600","700","800","fuld"): q(f"[data-b='{w}']").click(); v(700); ok(w=="fuld" or q(".scene iframe").bounding_box()["width"]==int(w),"visning "+w)
    fr=g.frame_locator(".scene iframe"); fr.locator("[class$=p0] [class$=g] label").click(); v(); ok(fr.locator("h3").first.is_visible(),"læservisningen kan klikkes uden scripts"); q("#egen").fill("500"); q("#egen").press("Tab"); v(700); ok(q(".scene iframe").bounding_box()["width"]==500,"egen bredde"); q("#ucss").check(); v(700); ok(fr.locator("h3").count()==6 and fr.locator("h3").last.is_visible(),"uden CSS vises alt")
    ok(not net,"intet sendes eller hentes fra nettet",net); ok(not js,"ingen fejl i konsollen",js)
    g.set_viewport_size(dict(width=375,height=800)); q("[data-fane=fort]").click(); v(); ok(g.evaluate("document.documentElement.scrollWidth<=innerWidth"),"værktøjet passer på mobil",g.evaluate("document.documentElement.scrollWidth")); g.screenshot(path=SK/"mobil.png",full_page=True)
    # ---------- den færdige kode, JavaScript slået fra ----------
    c2=b.new_context(java_script_enabled=False); h=c2.new_page(); e=h.evaluate
    for navn,k in KODE.items():
        ok(not re.search(r'<script|\son\w+\s*=|javascript:|@import|url\(',k,re.I) and "\n" not in k,navn+": intet JavaScript, én linje"); ok(k.count("OpenStreetMap-bidragydere")>=7,navn+": kreditering")
    p=re.match(r'<section id="(\w+)"',KODE["1-klik"])[1]; syn=lambda:[h.locator(f".{p}p{i}").is_visible() for i in range(7)].index(True)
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
