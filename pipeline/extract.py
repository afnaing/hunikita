import osmium, sys, pickle
PBF=sys.argv[1]; OUT=sys.argv[2]
X0,X1,Y0,Y1=106.55,107.12,-6.65,-6.03
fab=osmium.geom.WKBFactory(); rows=[]
def cats(t):
    g=lambda k:t.get(k) or ''; c=[]
    if g('railway') in ('station','halt') or (g('public_transport')=='station' and (g('train')=='yes' or g('subway')=='yes' or g('light_rail')=='yes')): c.append('stasiun')
    net=(g('network')+' '+g('operator')+' '+g('name')).lower()
    if 'transjakarta' in net and (g('highway')=='bus_stop' or g('public_transport') in ('platform','station') or g('amenity')=='bus_station'): c.append('halte')
    if g('amenity') in ('school','kindergarten'): c.append('sekolah')
    if g('amenity') in ('hospital','clinic','doctors') or g('healthcare') in ('hospital','clinic','centre'): c.append('faskes')
    if g('building') in ('office','government') or g('office')=='government': c.append('gedung')
    if g('boundary')=='administrative' and g('admin_level') in ('4','5','6','7'): c.append('admin')
    if g('name') and (g('office') or g('shop')=='mall' or g('amenity') in ('university','college','hospital','marketplace','place_of_worship') or g('building') in ('office','commercial','government') or g('tourism') or g('leisure') in ('park','stadium') or g('landuse') in ('commercial',) or g('place') in ('suburb','neighbourhood','village','quarter')): c.append('poi')
    return c
class H(osmium.SimpleHandler):
    def node(self,n):
        if not n.tags: return
        t=dict(n.tags); c=cats(t)
        if c and n.location.valid() and X0<=n.location.lon<=X1 and Y0<=n.location.lat<=Y1:
            rows.append((c,t,'n%d'%n.id,fab.create_point(n)))
    def area(self,a):
        t=dict(a.tags); c=cats(t)
        if not c: return
        try: w=fab.create_multipolygon(a)
        except Exception: return
        rows.append((c,t,('w' if a.from_way() else 'r')+str(a.orig_id()),w))
H().apply_file(PBF,locations=True,idx='flex_mem')
pickle.dump(rows,open(OUT,'wb')); print(len(rows))
