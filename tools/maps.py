"""Build offline maps. Run from the site root with the source directory as argument.
Inputs: Natural Earth 10m admin_1_states_provinces and populated_places shapefiles,
DataV areas_v3/bound/{adcode}_full.json saved as {adcode}.json (national and provincial).
Dependencies: numpy, shapely>=2.1, pyshp, geonamescache 3.0.2, opencc-python-reimplemented.
"""
import sys, json, re, math
from pathlib import Path
from collections import defaultdict
import numpy as np
import shapefile
import shapely as geo
from opencc import OpenCC

src = Path(sys.argv[1])
places_only = '--places-only' in sys.argv
place_data = {}
out = Path('assets/regions')
out.mkdir(exist_ok=True)
zh = OpenCC('t2s').convert
metadata, rows = Path('data/countries.js').read_text('utf8').split('window.countries=')
wdi = json.loads(metadata.split('=',1)[1].strip().rstrip(';'))
countries = json.loads(rows.strip().rstrip(';'))
for country in countries:
    country['pop'] = country['series']['pop'][wdi['years'].index(wdi['defaultYear'])]
ids = {c['iso']:c['id'] for c in countries}
ids.update(dict(XK='SRB',BQ='NLD',GP='FRA',GF='FRA',MQ='FRA',RE='FRA',YT='FRA'))
dump = lambda x: json.dumps(x,ensure_ascii=False,separators=(',',':'))

def anchor(g):
    part = max(geo.get_parts(g),key=lambda p:p.area)
    p = geo.maximum_inscribed_circle(part,tolerance=max(np.ptp(geo.get_coordinates(part),axis=0))/80)
    return p.coords[0]

def world():
    f = Path('assets/world.js')
    svg = json.loads(f.read_text('utf8').split('=',1)[1].strip().rstrip(';'))
    labels = {}
    for x,y,k,z in re.findall(r'<text x="(.*?)" y="(.*?)" data-label="(.*?)" data-scale="(.*?)"',svg):
        if float(z) <= 3:
            labels[k] = (float(x),float(y),float(z))
    for k,x,y in re.findall(r'<circle data-id="(\w+)" cx="(.*?)" cy="(.*?)"',svg):
        labels[k] = (float(x),float(y),5)
    parts = defaultdict(list)
    for k,d in re.findall(r'<path data-id="(\w+)" d="([^"]+)"',svg):
        if k in labels: continue
        for ring in re.findall('M([^Z]+)Z',d):
            points = [tuple(map(float,p.split(','))) for p in ring.split('L')]
            if len(points)>=3:
                g = geo.Polygon(points)
                if g.area: parts[k].append(g)
    for k,gs in parts.items():
        g = max(gs,key=lambda p:p.area)
        labels[k] = (*anchor(g),3.2 if g.area>320 else 4 if g.area>65 else 5)
    tags = []
    for c in sorted(countries,key=lambda c:(labels[c['id']][2],-(c['pop'] or 0))):
        k = c['id']
        x,y,z = labels[k]
        tags.append(f'<text x="{x:.2f}" y="{y:.2f}" data-label="{k}" data-scale="{z:g}">{c["name"]}</text>')
    svg = svg.split('<g class="labels">')[0]+'<g class="labels">'+''.join(tags)+'</g></g></svg>'
    f.write_text('window.worldSVG='+dump(svg)+';\n','utf8')

if not places_only:
    world()
def ne(layer):
    return shapefile.Reader(str(src/('ne_10m_'+layer+'.shp')))

def features(code):
    return [(f['properties'],geo.geometry.shape(f['geometry'])) for f in
            json.loads((src/f'{code}.json').read_bytes())['features'] if f['properties']['name']]

regions = defaultdict(list)
centers = {}
for rec in ne('admin_1_states_provinces').iterShapeRecords():
    r = rec.record
    code = {'PSX':'PSE','SDS':'SSD','SOL':'SOM','CYN':'CYP','KOS':'SRB'}.get(r.adm0_a3,r.adm0_a3)
    if code=='CHN' or code not in ids.values(): continue
    name = zh(r.name_zh) or r.name_en or r.name
    g = geo.geometry.shape(rec.shape.__geo_interface__)
    en = r.name_en or r.name
    # Natural Earth gives two Italian provinces their parent region's name.
    if code=='ITA':
        name,en = {'Liguria':('热那亚省','Genoa'),
                   'Trentino-South Tyrol':('博尔扎诺自治省','Bolzano')}.get(en,(name,en))
    regions[code].append([name,en,g,[]])
for p,g in features(100000):
    code = p['adcode']
    cities = []
    if code != 710000:
        for c,geom in features(code):
            cities.append([c['name'],'',geom])
            centers[p['name'],c['name']] = [*c.get('center',c.get('centroid')),None,c['adcode']]
    regions['CHN'].append([p['name'],'',g,cities])

locations = defaultdict(list)
names = {}
for p in ne('populated_places').iterRecords():
    if p.GEONAMESID and p.GEONAMESID>0 and p.NAME_ZH:
        names[p.GEONAMESID] = zh(p.NAME_ZH)
    code = ids.get(p.ISO_A2,p.ADM0_A3)
    if code in ('CHN','TWN') or code not in regions: continue
    en = p.NAME_EN or p.NAME
    locations[code].append((p.POP_MAX or 0,zh(p.NAME_ZH) or en,en,p.LONGITUDE,p.LATITUDE,p.GEONAMESID))

from importlib.resources import files
city_file = files('geonamescache').joinpath('data/cities500.json')
gazetteer = json.loads(city_file.read_bytes())
for p in gazetteer.values():
    code = ids.get(p['countrycode'])
    if p['countrycode']=='TW': code='CHN'
    elif code=='CHN' or code not in regions: continue
    en = p['name']
    name = names.get(p['geonameid']) or next((s for s in p['alternatenames'] if re.fullmatch('[一-鿿·]{2,14}',s)),en)
    locations[code].append((p['population'],name,en,p['longitude'],p['latitude'],p['geonameid']))

def path(g):
    rings = []
    for poly in geo.get_parts(g):
        if poly.geom_type!='Polygon': continue
        for ring in [poly.exterior,*poly.interiors]:
            pts = np.rint(geo.get_coordinates(ring)).astype(int)
            pts = pts[np.any(pts!=np.roll(pts,1,axis=0),axis=1)]
            if len(pts)>=3:
                rings.append('M'+' '.join(f'{x},{y}' for x,y in pts)+'Z')
    return ''.join(rings)

def build(code,rows):
    # Unwrap island groups and Alaska at the date line before computing the view.
    def unwrap(x,y):
        if code=='USA': x = np.where(x>0,x-360,x)
        elif code in ('RUS','NZL','FJI','KIR','TUV'): x = np.where(x<0,x+360,x)
        return x,y
    def project(g):
        def xy(x,y):
            x,y = unwrap(x,y)
            return (x-left)*scale*cos,(top-y)*scale
        return geo.transform(g,xy,interleaved=False)
    raw = [geo.transform(row[2],unwrap,interleaved=False) for row in rows]
    left,bottom,right,top = geo.total_bounds(raw)
    cos = math.cos(math.radians((bottom+top)/2))
    scale = 60000/max((right-left)*cos,top-bottom)
    # Merge unnamed offshore fragments into the nearest named unit.
    for row in rows[:]:
        if not row[0]:
            rows.remove(row)
            near = min(rows,key=lambda r:r[2].distance(row[2]))
            near[2] = geo.union(near[2],row[2])
    polys = [project(row[2]) for row in rows]
    tree = geo.STRtree(polys)
    used,seen = set(),set()
    metadata = {}
    for pop,name,en,x,y,gid in sorted(locations[code],reverse=True):
        if gid and gid>0 and gid in used: continue
        pt = project(geo.Point(x,y))
        i = tree.nearest(pt)
        if pt.distance(polys[i])>max(0.35*scale,50) and len(rows)>1: continue
        if code=='CHN' and rows[i][0]!='台湾省': continue
        if pop<15000 and len(rows[i][3])>=4: continue
        name = zh(name) if name!=en else name
        key = (i,name)
        if key in seen: continue
        seen.add(key)
        if gid and gid>0: used.add(gid)
        rows[i][3].append([name,en,pt])
        record = gazetteer.get(str(int(gid))) if gid and gid>0 else None
        metadata[rows[i][0],name] = [round(x,5),round(y,5),
            (record['population'] or None) if record else None, int(gid) if gid and gid>0 else None]
    def save_places(data):
        result = []
        for name,_,_,_,_,towns in data:
            points = [centers.get((name,t[0])) or metadata.get((name,t[0])) for t in towns]
            assert all(points), (code,name,[t[0] for t,p in zip(towns,points) if not p])
            result.append(points)
        place_data[code] = result
    if places_only:
        save_places(json.loads((out/(code+'.js')).read_text('utf8').split('=',1)[1].strip().rstrip(';')))
        return
    # Simplify shared borders together and keep small islands at larger scales.
    def simplify(gs,tol):
        if not all(g.is_valid for g in gs) or not geo.coverage_is_valid(gs):
            return geo.simplify(gs,tol/2)
        return geo.coverage_simplify(gs,tol)
    shapes = simplify(polys,12)
    data = []
    for (name,en,_,cities),g in zip(rows,shapes):
        d = path(g)
        assert d,(code,name)
        points = []
        if cities and cities[0][2].geom_type!='Point':
            cities = [(n,e,s) for (n,e,_),s in zip(cities,simplify([project(c[2]) for c in cities],2))]
        for n,e,shape in cities:
            if shape.geom_type=='Point':
                points.append([n,e if n!=e else '',round(shape.x),round(shape.y)])
            else:
                points.append([n,e,*map(round,anchor(shape)),path(shape)])
        data.append([name,en if name!=en else '',*map(round,anchor(g)),d,points])
    data.sort(key=lambda r:len(r[4]),reverse=True)
    save_places(data)
    (out/(code+'.js')).write_text('window.atlasRegions='+dump(data)+';\n','utf8')

for c in countries:
    assert regions[c['id']],c
    build(c['id'],regions[c['id']])

Path('data/city-index.js').write_text('window.atlasPlaces='+dump(place_data)+';\n','utf8')

