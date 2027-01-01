"""KORTSPOR etape 1: bygger CMS-prøven. Kortdata læses fra Kort-værksted (maptool), ODbL 1.0.
Kør: python3 byg_proeve.py sti/til/maptool udmappe"""
import sys, json, html, base64
from pathlib import Path
MT, UD = Path(sys.argv[1]), Path(sys.argv[2]); sys.path.insert(0, str(MT / "tools"))
import kortformat as kf
from pyproj import Transformer
from shapely.geometry import LineString, Polygon, box
from shapely import make_valid
from shapely.ops import linemerge, unary_union

W, H = 1280, 1000
VAND, LAND, SKOV, BY, ACC, SORT = "#cddbe1", "#fbf9f4", "#dde7d3", "#eee5d8", "#f58b1b", "#231f20"
PROJ = Transformer.from_crs(4326, kf.PROJ, always_xy=True).transform
d = kf.fra_html(MT / "index.html"); ox, oy = d["meta"]["o"]; e = d["meta"]["e"]; N = d["navne"]
E = lambda s: html.escape(s, quote=True)

FORT = dict(
  titel="Fra Næstved til det åbne hav", over="Demonstration",
  manchet="Tre stop fra byen til kysten. Teksterne er eksempler, men kortet og placeringerne er rigtige.",
  stop=[
    dict(navn="Næstved Havn", rubrik="Turen begynder ved kajen", lat=55.2253, lon=11.7558, bredde=3600,
         tekst=["Eksempeltekst: Her fortæller du, hvad læseren skal vide om det første sted.",
                "Kortet er zoomet ind på havnen. Gå videre, og se udsnittet skifte."]),
    dict(navn="Gavnø Slot", rubrik="Ud på øen i fjorden", lat=55.18885, lon=11.72448, bredde=4600,
         tekst=["Eksempeltekst: Gavnø ligger i Karrebæk Fjord, sydvest for Næstved.",
                "Hvert stop kan have sin egen zoom. Dette udsnit dækker et større område end det forrige."]),
    dict(navn="Karrebæksminde", rubrik="Hvor fjorden møder havet", lat=55.1775, lon=11.64778, bredde=3400,
         tekst=["Eksempeltekst: Turen slutter ved kysten, hvor en bro forbinder Karrebæksminde med Enø.",
                "Gå tilbage til oversigten for at se alle tre stop samlet."])])
for s in FORT["stop"]: s["xy"] = PROJ(s["lon"], s["lat"])

def sti(geoms, luk):
    ud = []
    for g in geoms:
        p = [(round(x), round(y)) for x, y in g]
        q = [p[0]]
        for a in p[1:]:
            if a != q[-1]: q.append(a)
        if luk and q[0] == q[-1]: q.pop()
        if len(q) < (3 if luk else 2): continue
        s = f"M{q[0][0]} {q[0][1]}l"; l = []
        for a, b in zip(q, q[1:]): l += [b[0] - a[0], b[1] - a[1]]
        t = ""
        for v in l: t += (str(v) if v < 0 or not t else " " + str(v))
        ud.append(s + t + ("z" if luk else ""))
    return "".join(ud)

def dele(g, typ):
    if g.is_empty: return []
    if g.geom_type == typ: return [g]
    return [y for x in getattr(g, "geoms", []) for y in dele(x, typ)]

VEJ = [  # (klasser, bredde i oversigt eller None, bredde i stop, farve)
  ((6, 7), None, 4, "#d3d0ca"), ((5,), None, 5, "#cbc7c0"), ((4,), 3.5, 7, "#c0bbb2"),
  ((3,), 4.5, 9, "#b5afa5"), ((2, 1, 0, 12, 13), 6.5, 12, "#a59e93")]

def kort(cx, cy, bredde, aktiv, pfx, navn):
    k = W / bredde; x0, y0 = cx - bredde / 2, cy + H / k / 2; ov = bredde > 8000
    P = lambda x, y: ((x - x0) * k, (y0 - y) * k)
    G = lambda p: [P(x * e + ox, y * e + oy) for x, y in p]
    ram = box(-12, -12, W + 12, H + 12); tol = 1.3 if ov else 0.9
    def flader(kl, mindst):
        ud = []
        for c, _, ringe in d["flader"]:
            if c != kl: continue
            r = [G(x) for x in ringe]; xs = [p[0] for p in r[0]]; ys = [p[1] for p in r[0]]
            if max(xs) < 0 or min(xs) > W or max(ys) < 0 or min(ys) > H: continue
            g = make_valid(Polygon(r[0], [x for x in r[1:] if len(x) > 2])).intersection(ram)
            ud += [q for q in dele(g, "Polygon") if q.area > mindst]
        u = unary_union(ud).simplify(tol) if ud else Polygon()
        return sti([ring.coords for q in dele(u, "Polygon") if q.area > mindst for ring in (q.exterior, *q.interiors)], True)
    o = [f'<rect width="{W}" height="{H}" fill="{VAND}"/>']
    for kl, f, a in ((0, LAND, 20), (2, BY, 250), (1, SKOV, 350), (3, VAND, 90)):
        s = flader(kl, a * (2 if ov else 1))
        if s: o.append(f'<path fill="{f}" fill-rule="evenodd" d="{s}"/>')
    o.append('<g fill="none" stroke-linejoin="round" stroke-linecap="round">')
    def linjer(kls):
        g = [LineString(G(l[3])).intersection(ram) for l in d["linjer"] if l[0] in kls]
        g = [q for x in g for q in dele(x, "LineString")]
        if not g: return ""
        m = linemerge(g) if len(g) > 1 else g[0]
        return sti([q.simplify(tol).coords for q in dele(m, "LineString") if q.length > 6], False)
    s = linjer((11,));  o.append(f'<path stroke="{VAND}" stroke-width="{3 if ov else 5}" d="{s}"/>' if s else "")
    for kls, a, b, f in VEJ:
        if (a if ov else b) and (s := linjer(kls)): o.append(f'<path stroke="{f}" stroke-width="{a if ov else b}" d="{s}"/>')
    s = linjer((10,)); o.append(f'<path stroke="#77716a" stroke-width="{3 if ov else 4}" stroke-dasharray="14 8" stroke-linecap="butt" d="{s}"/>' if s else "")
    pk = [P(*t["xy"]) for t in FORT["stop"]]
    o.append(f'<path stroke="{SORT}" stroke-width="5" stroke-dasharray="2 13" d="M{" ".join(f"{x:.0f} {y:.0f}" for x, y in pk)}"/></g>')
    # Navne: vigtigste først, intet overlap med markører eller hinanden
    optaget = [box(x - 62, y - 62, x + 62, y + 62) for x, y in pk]; t = []
    optaget.append(box(0, H - 80, 420, H))
    kand = []
    for n, typ, rang, _, x, y in d["steder"]:
        x, y = P(x * e + ox, y * e + oy)
        if 0 < x < W and 0 < y < H and not (ov and typ == 3 and rang < 12): kand.append((typ != 6, typ if typ < 5 else 2, -rang, N[n], typ, x, y))
    set_ = set()
    for _, _, _, n, typ, x, y in sorted(kand):
        if n in set_: continue
        fs = 46 if typ < 2 else 36 if typ in (2, 6) else 31
        b = len(n) * fs * .56
        for dx, dy in ((0, 0), (0, -75), (0, 85), (b/2 + 70, 0), (-b/2 - 70, 0), (b/2+40, -60), (-b/2-40, -60), (b/2+40, 70), (-b/2-40, 70)):
            bx = box(x + dx - b/2 - 8, y + dy - fs*.8, x + dx + b/2 + 8, y + dy + fs*.4)
            if bx.bounds[0] > 8 and bx.bounds[2] < W - 8 and bx.bounds[1] > 8 and bx.bounds[3] < H - 8 and not any(bx.intersects(q) for q in optaget): break
        else: continue
        optaget.append(bx); set_.add(n)
        vand = ' fill="#3c6475" font-style="italic"' if typ == 6 else ''
        # "z" = mindre navn, skjules på smal skærm
        t.append(f'<text class="{pfx}{"y" if typ in (0,1,2,6) else "z"}" x="{x+dx:.0f}" y="{y+dy:.0f}" font-size="{fs}"{vand}>{E(n)}</text>')
    o.append(f'<g text-anchor="middle" font-weight="600" fill="{SORT}" stroke="#fff" stroke-width="7" stroke-linejoin="round" paint-order="stroke">{"".join(t)}</g>')
    # Målestok
    m = next(v for v in (5000, 2000, 1000, 500) if v * k < 360); l = m * k
    o.append(f'<path d="M34 {H-46}v14h{l:.0f}v-14" fill="none" stroke="{SORT}" stroke-width="5"/><text x="{34+l+16:.0f}" y="{H-28}" class="{pfx}q" font-size="30" fill="{SORT}" stroke="#fff" stroke-width="7" paint-order="stroke">{str(m//1000)+" km" if m>=1000 else str(m)+" m"}</text>')
    for i, (x, y) in sorted(enumerate(pk), key=lambda z: z[0] == aktiv):
        if not (-40 < x < W + 40 and -40 < y < H + 40): continue
        on = i == aktiv or aktiv is None
        ring = f'<circle r="50" fill="none" stroke="{SORT}" stroke-width="6"/>' if i == aktiv else ''
        o.append(f'<g transform="translate({x:.0f} {y:.0f})"><g class="{pfx}m">{ring}<circle r="36" fill="{ACC if on else "#fff"}" stroke="{SORT}" stroke-width="5"/><text y="14" font-size="40" font-weight="700" text-anchor="middle" fill="{SORT}">{i+1}</text></g></g>')
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="100%" role="img" aria-label="{E(navn)}" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif" style="display:block;width:100%;height:auto">{"".join(o)}</svg>'
    return svg, [(100*x/W, 100*y/H) for x, y in pk]

xs = [s["xy"][0] for s in FORT["stop"]]; ys = [s["xy"][1] for s in FORT["stop"]]
OV = ((min(xs)+max(xs))/2, (min(ys)+max(ys))/2, max(max(xs)-min(xs), (max(ys)-min(ys))*W/H) * 1.55)
def alle_kort(p):
    n = [s["navn"] for s in FORT["stop"]]
    return [kort(*OV, None, p, "Kort over alle stop: " + ", ".join(f"{i+1}. {x}" for i, x in enumerate(n)))] + \
           [kort(*s["xy"], s["bredde"], i, p, f"Kort over stop {i+1}: {s['navn']}") for i, s in enumerate(FORT["stop"])]

KRED = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap-bidragydere</a>'
NOTE = "Den prikkede linje viser rækkefølgen, ikke en rute."
S = FORT["stop"]; n = len(S)

def css(p):
    r = "#" + p
    vis = ",".join(f"{r}-r{i}:checked~.{p}ps>.{p}p{i}" for i in range(n + 1))
    akt = ",".join(f"{r}-r{i}:checked~.{p}n>.{p}n{i}" for i in range(n + 1))
    fok = ",".join(f"{r}-r{i}:focus-visible~.{p}n>.{p}n{i}" for i in range(n + 1))
    return f"""{r}{{all:revert;display:block;position:relative;container-type:inline-size;box-sizing:border-box;max-width:1000px;margin:24px auto;background:#f7efe3;color:#231f20;font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;text-align:left;border:1px solid #dcd4c8;border-radius:9px;overflow:hidden}}
{r} *:not(svg,svg *){{all:revert;box-sizing:border-box;font-family:inherit}}
{r} [hidden]{{display:none!important}}
{r} svg{{display:block!important;width:100%!important;height:auto!important;max-width:none!important;margin:0!important}}
{r} .{p}r{{display:block!important;position:absolute;left:0;top:0;width:1px;height:100%;margin:0;opacity:0;pointer-events:none;appearance:none}}
{r} .{p}r~.{p}n{{display:flex!important;gap:6px;padding:10px;background:#231f20;overflow-x:auto}}
{r} .{p}n label{{display:block;flex:none;padding:7px 13px;min-width:40px;text-align:center;background:#fff;color:#231f20;border-radius:7px;font-size:15px;font-weight:600;line-height:1.5;cursor:pointer}}
{r} .{p}n label:hover{{background:#ffe3bf}}
{akt}{{background:#f58b1b!important;text-decoration:underline;text-underline-offset:3px}}
{fok}{{outline:3px solid #fff;outline-offset:2px}}
{r} .{p}ps{{display:grid}}
{r} .{p}p{{display:block;min-width:0;transition:opacity .25s}}
{r} .{p}r~.{p}ps>.{p}p{{grid-area:1/1;visibility:hidden;opacity:0}}
{vis}{{visibility:visible!important;opacity:1!important}}
{r} .{p}k{{position:relative;margin:0;overflow:hidden}}
{r} .{p}r~* .{p}h{{display:block!important;position:absolute;width:44px;height:44px;transform:translate(-50%,-50%);border-radius:50%;cursor:pointer;font-size:0}}
{r} .{p}h:hover{{box-shadow:0 0 0 3px #231f20}}
{r} .{p}c{{display:block;padding:5px 12px;background:#fcf9f4;font-size:12px;line-height:1.5;color:#5f5852}}
{r} .{p}c a{{color:#5f5852}}
{r} .{p}b{{display:flex;flex-direction:column;padding:18px}}
{r} .{p}o{{margin:0 0 4px;font-size:14px;font-weight:600;color:#5f5852}}
{r} .{p}t{{margin:0 0 10px;font-size:26px;line-height:1.2;font-weight:700;letter-spacing:-.4px}}
{r} .{p}b p.{p}x{{margin:0 0 12px;font-size:17px;line-height:1.55}}
{r} .{p}l{{margin:0 0 12px;padding-left:24px}}
{r} .{p}r~* .{p}g{{display:flex!important;justify-content:space-between;gap:8px;margin-top:auto;padding-top:6px}}
{r} .{p}g label{{padding:10px 14px;border:1px solid #b9aea3;border-radius:7px;background:#fff;font-size:15px;font-weight:600;cursor:pointer}}
{r} .{p}g label:hover{{background:#ffe3bf}}
{r} .{p}g .{p}f{{margin-left:auto;background:#f58b1b;border-color:#f58b1b}}
@container (min-width:640px){{{r} .{p}p{{display:grid;grid-template-columns:minmax(0,58fr) minmax(0,42fr)}}{r} .{p}b{{padding:22px}}}}
@container (max-width:480px){{{r} .{p}m{{transform:scale(1.5)}}{r} text.{p}y{{font-size:50px}}{r} text.{p}q{{font-size:44px}}{r} text.{p}z{{display:none}}}}
@media (prefers-reduced-motion:reduce){{{r} .{p}p{{transition:none}}}}""".replace("\n", "")

def css_details(p):
    r = "#" + p
    c = css(p); i = c.index(f"{r} .{p}r{{"); j = c.index(f"{r} .{p}k{{")
    return c[:i] + f"{r} .{p}d{{display:block;border-top:1px solid #dcd4c8;background:#fcf9f4}}{r} .{p}d>summary{{display:flex;align-items:center;gap:10px;padding:12px 16px;font-weight:600;font-size:17px;cursor:pointer;list-style:none;background:#fff}}{r} .{p}d>summary::-webkit-details-marker{{display:none}}{r} .{p}d>summary::after{{content:'Vis';margin-left:auto;font-size:14px;font-weight:600;text-decoration:underline}}{r} .{p}d[open]>summary::after{{content:'Skjul'}}{r} .{p}d>summary:hover{{background:#ffe3bf}}{r} .{p}d>summary:focus-visible{{outline:3px solid #231f20;outline-offset:-3px}}{r} .{p}i{{flex:none;width:30px;height:30px;border-radius:50%;border:2px solid #231f20;background:#f58b1b;text-align:center;line-height:26px;font-size:15px}}" + c[j:]

def tekst(s, p): return "".join(f'<p class="{p}x">{E(t)}</p>' for t in s["tekst"])
def oversigt(p): return f'<ol class="{p}l">' + "".join(f"<li>{E(s['navn'])}</li>" for s in S) + "</ol>"

def radio(p):
    K = alle_kort(p); L = lambda i, c, t: f'<label hidden for="{p}-r{i}" class="{p}{c}">{t}</label>'
    def panel(i):
        svg, pk = K[i]
        hit = "".join(f'<label hidden for="{p}-r{j+1}" class="{p}h" style="left:{x:.1f}%;top:{y:.1f}%" title="{E(S[j]["navn"])}">{j+1}</label>' for j, (x, y) in enumerate(pk) if 0 < x < 100 and 0 < y < 100 and j + 1 != i)
        km = f'<div><div class="{p}k">{svg}{hit}</div><small class="{p}c">{KRED}. {NOTE}</small></div>'
        if i == 0:
            return f'<div class="{p}p {p}p0">{km}<div class="{p}b"><p class="{p}o">{E(FORT["over"])}</p><h2 class="{p}t">{E(FORT["titel"])}</h2><p class="{p}x">{E(FORT["manchet"])}</p>{oversigt(p)}<div hidden class="{p}g">{f"<label for={chr(34)}{p}-r1{chr(34)} class={chr(34)}{p}f{chr(34)}>Start turen</label>"}</div></div></div>'
        s = S[i-1]
        nav = f'<label for="{p}-r{i-1}">{"Oversigt" if i == 1 else "Forrige"}</label><label for="{p}-r{(i+1)%(n+1)}" class="{p}f">{"Næste" if i < n else "Til oversigten"}</label>'
        return f'<div class="{p}p {p}p{i}">{km}<div class="{p}b"><p class="{p}o">Stop {i} af {n}: {E(s["navn"])}</p><h3 class="{p}t">{E(s["rubrik"])}</h3>{tekst(s, p)}<div hidden class="{p}g">{nav}</div></div></div>'
    inp = "".join(f'<input hidden type="radio" name="{p}-v" id="{p}-r{i}" class="{p}r" aria-label="{"Oversigt" if i == 0 else f"Stop {i}: " + E(S[i-1]["navn"])}"{" checked" if i == 0 else ""}>' for i in range(n + 1))
    nav = f'<div hidden class="{p}n" aria-hidden="true">' + "".join(f'<label for="{p}-r{i}" class="{p}n{i}"{"" if i == 0 else f" title={chr(34)}{E(S[i-1]["navn"])}{chr(34)}"}>{"Oversigt" if i == 0 else i}</label>' for i in range(n + 1)) + '</div>'
    return f'<section id="{p}" aria-label="{E(FORT["titel"])}"><style>{css(p)}</style>{inp}{nav}<div class="{p}ps">{"".join(panel(i) for i in range(n+1))}</div></section>'

def details(p):
    K = alle_kort(p)
    km = lambda i: f'<div><div class="{p}k">{K[i][0]}</div><small class="{p}c">{KRED}. {NOTE}</small></div>'
    u = f'<div class="{p}p">{km(0)}<div class="{p}b"><p class="{p}o">{E(FORT["over"])}</p><h2 class="{p}t">{E(FORT["titel"])}</h2><p class="{p}x">{E(FORT["manchet"])}</p>{oversigt(p)}</div></div>'
    for i, s in enumerate(S, 1):
        u += f'<details class="{p}d" name="{p}-d"{" open" if i == 1 else ""}><summary><span class="{p}i">{i}</span> {E(s["navn"])}</summary><div class="{p}p">{km(i)}<div class="{p}b"><p class="{p}o">Stop {i} af {n}</p><h3 class="{p}t">{E(s["rubrik"])}</h3>{tekst(s, p)}</div></div></details>'
    return f'<section id="{p}" aria-label="{E(FORT["titel"])}"><style>{css_details(p)}</style>{u}</section>'

def statisk(p, billeder=False):
    K = alle_kort(p); F = "float:none;font-style:normal;text-transform:none;letter-spacing:normal;font-family:system-ui,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#231f20;"
    def km(i):
        svg = K[i][0]
        if billeder:
            alt = E("Kort over alle stop" if i == 0 else f"Kort over stop {i}: {S[i-1]['navn']}")
            raa = svg.replace('width="100%"', f'width="{W}" height="{H}"').replace(' style="display:block;width:100%;height:auto"', '')
            svg = f'<img alt="{alt}" width="{W}" height="{H}" style="display:block;width:100%;height:auto;margin:0" src="data:image/svg+xml;base64,{base64.b64encode(raa.encode()).decode()}">'
        svg = svg.replace("display:block;width:100%;height:auto", "display:block!important;width:100%!important;height:auto!important;max-width:none!important;float:none", 1)
        return svg + f'<p style="{F}margin:0;padding:5px 12px;font-size:12px;line-height:1.5;color:#5f5852">{KRED}. {NOTE}</p>'
    P = lambda t: f'<p style="{F}margin:0 0 12px;font-size:17px;line-height:1.55">{t}</p>'
    O = lambda t: f'<p style="{F}margin:0 0 4px;font-size:14px;font-weight:600;color:#5f5852">{t}</p>'
    R = lambda h, t: f'<{h} style="{F}margin:0 0 10px;font-size:26px;line-height:1.2;font-weight:700">{t}</{h}>'
    B = lambda x: f'<div style="display:block;float:none;border:0;margin:0;padding:18px 18px 10px">{x}</div>'
    u = B(O(E(FORT["over"])) + R("h2", E(FORT["titel"])) + P(E(FORT["manchet"]))) + km(0)
    for i, s in enumerate(S, 1):
        u += '<div style="display:block;float:none;margin:0;padding:0;border:0;border-top:1px solid #dcd4c8">' + km(i) + B(O(f"Stop {i} af {n}: {E(s['navn'])}") + R("h3", E(s["rubrik"])) + "".join(P(E(t)) for t in s["tekst"])) + '</div>'
    return f'<section aria-label="{E(FORT["titel"])}" style="display:block;padding:0;max-width:700px;margin:24px auto;background:#f7efe3;border:1px solid #dcd4c8;border-radius:9px;overflow:hidden">{u}</section>'

def side(krop): return f'<!doctype html><html lang="da"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{E(FORT["titel"])}</title></head><body style="margin:0;background:#f7efe3">{krop}</body></html>'
def uden_margen(t): return t.replace("margin:24px auto", "margin:0 auto", 1)

URL = "https://roberthendel-dk.github.io/kort-spor/proeve/fortaelling.html"
IF = f'title="{E(FORT["titel"])}" width="100%" height="720" loading="lazy" style="display:block;width:100%;height:720px;height:clamp(540px,(700px - 100vw)*999,720px);border:0"'
fort = side(uden_margen(radio("ks5e")))
VAR = {
 "1-radioknapper.txt": radio("ks1a"),
 "2-foldud.txt": details("ks2b"),
 "3-statisk.txt": statisk("ks3c"),
 "3b-statisk-med-billeder.txt": statisk("ks3d", True),
 "4-iframe-i-koden.txt": f'<iframe {IF} sandbox="allow-popups allow-popups-to-escape-sandbox" srcdoc="{E(side(uden_margen(radio("ks4d"))))}"></iframe>',
 "5-iframe-med-link.txt": f'<iframe {IF} src="{URL}"></iframe>'}
if __name__ == "__main__":
    (UD / "proeve").mkdir(parents=True, exist_ok=True)
    for f, t in VAR.items():
        assert "\n" not in t; (UD / "proeve" / f).write_text(t, "utf-8"); print(f, round(len(t.encode())/1000, 1), "kB")
    (UD / "proeve" / "fortaelling.html").write_text(fort, "utf-8")
    (UD / "tests" / "to-paa-en-side.json").write_text(json.dumps([radio("ksAA"), radio("ksBB")]), "utf-8")
    sk = (Path(__file__).parent / "proeveside.html").read_text("utf-8")
    (UD / "index.html").write_text(sk.replace("%KODER%", json.dumps(VAR, ensure_ascii=False).replace("<", "\\u003c")), "utf-8")
