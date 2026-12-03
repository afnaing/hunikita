import pickle, sys, geopandas as gpd
from shapely import wkb
rows=pickle.load(open(sys.argv[1],'rb'))
recs=[]
for c,t,o,w in rows:
    g=wkb.loads(w)
    for k in c: recs.append(dict(cat=k,osm=o,tags=t,name=t.get('name',''),geometry=g))
G=gpd.GeoDataFrame(recs,crs=4326); print(G.cat.value_counts())
pickle.dump(G,open(sys.argv[2],'wb'))
a=G[G.cat=='admin'].copy(); a['lvl']=a.tags.map(lambda t:t.get('admin_level'))
a=a[a.geom_type.isin(['Polygon','MultiPolygon'])]
print(a[a.lvl.isin(['4','5'])][['name','lvl']].to_string())
print((a.lvl=='6').sum(),(a.lvl=='7').sum())
