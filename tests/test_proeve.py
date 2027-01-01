import sys, re, json, math
from pathlib import Path
from playwright.sync_api import sync_playwright
U=Path(sys.argv[1]); SK=Path(sys.argv[2]); SK.mkdir(exist_ok=True)
fejl=[]
def ok(b,t):
    print("OK  " if b else "FEJL",t); b or fejl.append(t)
T={f.name:f.read_text() for f in sorted(U.glob("[1-5]*.txt"))}
for f,t in T.items():
    ids=re.findall(r'\sid="([^"]+)"',t)
    ok(not re.search(r'<script|\son\w+=|javascript:|@import|url\(',t,re.I) and len(ids)==len(set(ids)),f+": ingen script, event handlers, eksterne CSS-kald eller dublerede id'er")
ond="*{margin:3px;padding:2px;letter-spacing:1px} p,label,a,h2,h3,small{color:red;font:italic 30px serif;text-transform:uppercase;float:left} label,input{display:inline-block;width:100%} div{display:flex;border:2px solid blue} svg{width:20px;height:20px;max-width:30px} section{background:lime;padding:50px} details,summary{float:right}"
side=lambda k,c="",w=None:f'<!doctype html><html lang=da><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>body{{margin:0 {"auto" if w else "0"};{"max-width:%dpx"%w if w else ""}}}{c}</style><div style="height:600px">Artikel før</div>{k}<div style="height:900px" id=efter>Artikel efter</div>'
with sync_playwright() as pw:
    b=pw.chromium.launch()
    cx=b.new_context(java_script_enabled=True,viewport=dict(width=1100,height=800)); g=cx.new_page()
    syn=lambda p,r:g.evaluate("([p])=>[...document.querySelectorAll('#'+p+' .'+p+'p')].map(e=>getComputedStyle(e).visibility=='visible')",[p])
    R=T["1-radioknapper.txt"]
    for w in (320,600,700,800,1000):
        g.set_viewport_size(dict(width=w if w<600 else w+60,height=900)); g.set_content(side(R,w=w))
        ok(g.evaluate("document.documentElement.scrollWidth<=innerWidth"),f"radio {w}: ingen vandret rulning")
        g.evaluate("scrollTo(0,560)"); g.wait_for_timeout(50)
        y=g.evaluate("scrollY"); h=g.evaluate("document.getElementById('ks1a').offsetHeight"); hop=0; rigtig=True
        for i,sel in enumerate([".ks1ap0 .ks1ag label",".ks1ap1 .ks1af",".ks1ap2 .ks1af",".ks1ap3 .ks1ag label:first-child",".ks1an3",".ks1ap3 .ks1af"]):
            g.locator("#ks1a "+sel).click(); g.wait_for_timeout(320)
            rigtig&=syn("ks1a",0).index(True)==[1,2,3,2,3,0][i] and syn("ks1a",0).count(True)==1
            hop=max(hop,abs(g.evaluate("scrollY")-y)); y=g.evaluate("scrollY")
        # markør-klik
        g.locator("#ks1a .ks1ap0 .ks1ah").nth(1).click(); g.wait_for_timeout(300); rigtig&=syn("ks1a",0)[2]
        print("   højde",h,"største rul ved klik",hop); ok(rigtig,f"radio {w}: næste, forrige, numre og markør skifter rigtigt")
        ok(g.evaluate("document.getElementById('ks1a').offsetHeight")==h,f"radio {w}: siden hopper ikke i højden")
        if w in(320,700,1000):
            for i in(0,1,2,3):
                g.locator(f"#ks1a .ks1an{i}").click(); g.wait_for_timeout(300); g.locator("#ks1a").screenshot(path=SK/f"radio-{w}-{i}.png")
    g.set_viewport_size(dict(width=760,height=900)); g.set_content(side(R,w=700))
    g.locator("#ks1a-r0").focus(); g.keyboard.press("ArrowRight"); g.keyboard.press("ArrowRight"); g.wait_for_timeout(300)
    ok(syn("ks1a",0)[2],"tastatur: piletaster skifter stop"); g.locator("#ks1a").screenshot(path=SK/"fokus.png")
    # to på en side, JS slået fra, fjendtlig CSS
    A,B=json.loads((Path(__file__).parent/"to-paa-en-side.json").read_text())
    c2=b.new_context(java_script_enabled=False,viewport=dict(width=760,height=900)); q=c2.new_page(); q.set_content(side(A+B,w=700))
    q.locator("#ksAA .ksAAn2").click(); q.wait_for_timeout(300)
    ok(q.locator("#ksAA .ksAAp2").is_visible() and q.locator("#ksBB .ksBBp0").is_visible() and not q.locator("#ksBB .ksBBp2").is_visible(),"JavaScript slået fra, to på samme side: påvirker ikke hinanden")
    for navn,k,r in(("radio",R,"#ks1a"),("foldud",T["2-foldud.txt"],"#ks2b"),("statisk",T["3-statisk.txt"],"section")):
        g.set_content(side(k,ond,700)); g.locator(r).screenshot(path=SK/f"ond-{navn}.png")
        før=side("",ond,700); g.set_content(side(k,"",700)); g.locator(r).screenshot(path=SK/f"ren-{navn}.png")
    g.set_content(side('<p id=pp>Hej</p>',"",700)); a=g.evaluate("JSON.stringify([...Object.entries(getComputedStyle(pp))].filter(x=>isNaN(x[0])))")
    g.set_content(side('<p id=pp>Hej</p>'+R,"",700)); ok(a==g.evaluate("JSON.stringify([...Object.entries(getComputedStyle(pp))].filter(x=>isNaN(x[0])))"),"avisens egne afsnit er uændrede")
    # CSS fjernet / input fjernet
    u=re.sub(r'<style>.*?</style>','',R); g.set_content(side(u,w=700)); txt=g.inner_text("section")
    ok(all(x in txt for x in("Turen begynder ved kajen","Ud på øen","Hvor fjorden møder")) and "Næste" not in txt,"uden <style>: hele fortællingen kan læses, og knapperne er skjult"); g.locator("section").screenshot(path=SK/"uden-style.png")
    g.set_content(side(re.sub(r'<input[^>]*>','',R),w=700)); ok(all(g.locator(f".ks1ap{i}").is_visible() for i in range(4)) and g.evaluate("new Set([...document.querySelectorAll('.ks1ap')].map(e=>e.offsetTop)).size")==4 and not g.locator(".ks1an").is_visible(),"uden <input>: alle stop vises under hinanden uden døde knapper"); g.locator("section").screenshot(path=SK/"uden-input.png")
    for f in("3b-statisk-med-billeder.txt","4-iframe-i-koden.txt"):
        g.set_content(side(T[f],w=700)); g.wait_for_timeout(500)
        if f[0]=="4":
            fr=g.frame_locator("iframe"); fr.locator(".ks4dn2").click(); g.wait_for_timeout(300); ok(fr.locator(".ks4dp2").is_visible(),"iframe: virker med sandbox uden allow-scripts"); g.locator("iframe").screenshot(path=SK/"iframe.png")
        else: ok(g.evaluate("[...document.images].length==4&&[...document.images].every(i=>i.complete&&i.naturalWidth>0)"),"3b: alle kortbilleder vises"); g.locator("section").screenshot(path=SK/"3b.png")
    g.set_viewport_size(dict(width=760,height=900)); g.set_content(side(T["2-foldud.txt"],w=700)); g.locator("summary").nth(1).click(); g.wait_for_timeout(200)
    ok(g.evaluate("[...document.querySelectorAll('details')].map(d=>d.open).join()")=="false,true,false","foldud: ét stop åbent ad gangen"); g.locator("section").screenshot(path=SK/"foldud.png")
    # prøvesiden
    c3=b.new_context(viewport=dict(width=1200,height=900)); c3.grant_permissions(["clipboard-read","clipboard-write"]); h=c3.new_page(); js=[]; h.on("pageerror",lambda e:js.append(str(e)))
    h.goto((U.parent/"index.html").resolve().as_uri()); knap=h.locator(".kopi"); rigtig=True
    for i,(f,k) in enumerate(T.items()):
        knap.nth(i).click(); h.wait_for_timeout(80); rigtig&=h.evaluate("navigator.clipboard.readText()")==k
    ok(rigtig and knap.count()==6,"prøvesiden: alle seks knapper kopierer den rigtige kode")
    h.locator("[data-svar]").first.click(); h.locator("textarea").first.fill("Testnote"); h.locator("#resultat").click(); h.wait_for_timeout(80); r=h.evaluate("navigator.clipboard.readText()")
    ok("1 Radioknapper: Virker. Testnote" in r and "ikke prøvet" in r,"prøvesiden: resultatet kopieres"); h.reload(); ok(h.locator("textarea").first.input_value()=="Testnote" and not js,"prøvesiden: svar huskes, ingen fejl")
    h.screenshot(path=SK/"side.png",full_page=True); h.set_viewport_size(dict(width=360,height=800)); ok(h.evaluate("document.documentElement.scrollWidth<=innerWidth"),"prøvesiden: passer på mobil"); h.screenshot(path=SK/"side-mobil.png")
    b.close()
print("\nFEJL:",fejl or "ingen")
