"""Afstand fra uafhængigt opgivne koordinater til samme objekt i kortdata."""
import sys; from pathlib import Path
MT=Path(sys.argv[1]); sys.path.insert(0,str(MT/"tools")); import kortformat as k
from pyproj import Transformer; from shapely.geometry import LineString, Point, Polygon
d=k.fra_html(MT/"index.html"); ox,oy=d["meta"]["o"]; e=d["meta"]["e"]; N=d["navne"]; P=Transformer.from_crs(4326,k.PROJ,always_xy=True).transform
L=[(N[d["grupper"][l[1]-1][0]] if l[1] else "",LineString([(x*e+ox,y*e+oy) for x,y in l[3]])) for l in d["linjer"] if l[0]<10]
for navn,la,lo in (("Broen til Gavnø (waymarking.com)",55+11.260/60,11+43.591/60),("Gavnø Slot (waymarking.com)",55+11.331/60,11+43.469/60)):
    a=min((g.distance(Point(P(lo,la))),n) for n,g in L); print(navn,"nærmeste vej i kortet:",round(a[0]),"m",a[1])
st={N[s[0]]:Point(s[4]*e+ox,s[5]*e+oy) for s in d["steder"] if s[3]==3 or N[s[0]]=="Karrebæksminde"}
for navn,la,lo in (("Karrebæksminde",55.1775,11.64778),("Næstved",55.22992,11.76092)):
    if navn in st: print(navn,"bymidte, afvigelse til kortets navnepunkt:",round(st[navn].distance(Point(P(lo,la)))),"m")
land=[Polygon([(x*e+ox,y*e+oy) for x,y in f[2][0]],[[(x*e+ox,y*e+oy) for x,y in h] for h in f[2][1:]]) for f in d["flader"] if f[0]==0]
from shapely import make_valid
for navn,la,lo in (("Næstved Havn (marinelink.com)",55.2253,11.7558),("Inderhavnen, Karrebæksminde (seame.com)",55+10/60+42/3600,11+39/60+16.8/3600)):
    p=Point(P(lo,la)); print(navn,"afstand til kystlinje i kortet:",round(min(make_valid(g).boundary.distance(p) for g in land)),"m")
