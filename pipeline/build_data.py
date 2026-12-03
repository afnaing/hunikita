"""Pipeline data HUNIKITA.
Input : PBF BBBike (Jabodetabek) -> hasil extract.py (pickle), opsional layer BIG kelurahan.
Output: public/data/*.json dan pipeline/out/kandidat_untuk_sheet.csv
"""
import pickle, json, sys, re, geopandas as gpd, pandas as pd, numpy as np
from shapely import wkb
from shapely.ops import unary_union
OUT='public/data/'
G=pickle.load(open(sys.argv[1],'rb'))
U=lambda g:g.to_crs(32748)
def js(name,obj): open(OUT+name,'w').write(json.dumps(obj,ensure_ascii=False,separators=(',',':')))
r5=lambda v:round(float(v),5)

# ---------- admin ----------
a=G[G.cat=='admin'].copy(); a['lvl']=a.tags.map(lambda t:t.get('admin_level'))
a=a[a.geom_type.isin(['Polygon','MultiPolygon'])]
kota=a[(a.lvl=='5')&a.name.str.startswith('Jakarta')].dissolve('name').reset_index()[['name','geometry']]
dki=unary_union(kota.geometry); dkiU=gpd.GeoSeries([dki],crs=4326).to_crs(32748).iloc[0]
dki2=gpd.GeoSeries([dkiU.buffer(2000)],crs=32748).to_crs(4326).iloc[0]
kec=a[(a.lvl=='6')].copy(); kec=kec[kec.representative_point().within(dki)]
kel=a[(a.lvl=='7')].copy(); kel=kel[kel.representative_point().within(dki)]
kec['kota']=[next((k.name for k in kota.itertuples() if k.geometry.contains(p)),'') for p in kec.representative_point()]
# Opsional: layer BIG kelurahan (argumen ke-2, .gpkg) menggantikan batas OSM untuk wilayah yang dicakupnya
if len(sys.argv)>2:
    from shapely import force_2d
    big=gpd.read_file(sys.argv[2]).to_crs(4326); big['geometry']=big.geometry.map(force_2d)
    big['kota']=big.WADMKK.str.replace('Kota Administrasi ','',regex=False)
    bkel=big.rename(columns={'WADMKD':'name'})[['name','geometry']]
    bkec=big.dissolve('WADMKC').reset_index().rename(columns={'WADMKC':'name'})[['name','kota','geometry']]
    cov=unary_union(big.geometry)
    kec=pd.concat([kec[~kec.representative_point().within(cov)][['name','kota','geometry']],bkec],ignore_index=True)
    kel=pd.concat([kel[~kel.representative_point().within(cov)][['name','geometry']],bkel],ignore_index=True)
    kec=gpd.GeoDataFrame(kec,crs=4326); kel=gpd.GeoDataFrame(kel,crs=4326)
    print('BIG dipakai untuk',big.kota.unique().tolist())
def simp(df,tol): d=df.copy(); d['geometry']=U(d).simplify(tol).to_crs(4326); return d
geo=lambda df,cols:json.loads(df[cols+['geometry']].to_json(drop_id=True))
k2=simp(kec,30); k2['geometry']=k2.geometry.map(lambda g:g)
js('kecamatan.geojson',geo(k2.rename(columns={'name':'nama'}),['nama','kota']))
js('kota.geojson',geo(simp(kota,40).rename(columns={'name':'nama'}),['nama']))
print('kota',len(kota),'kec',len(kec),'kel',len(kel))

P=G[G.cat!='admin'].copy(); P['geometry']=P.geometry.representative_point()
T=lambda df,k:df.tags.map(lambda t:t.get(k) or '')
def dedupe(df,m=60):
    u=U(df); key=pd.DataFrame({'n':df.name.str.lower(),'x':(u.geometry.x//m),'y':(u.geometry.y//m)},index=df.index)
    return df.loc[~key.duplicated()]

# ---------- stasiun (seluruh area) ----------
s=P[(P.cat=='stasiun')&(P.name!='')].copy()
def moda(t):
    n=(t.get('network','')+t.get('operator','')+t.get('name','')).lower()
    if t.get('station')=='subway' or t.get('subway')=='yes' or 'mrt' in n: return 'MRT'
    if t.get('station')=='light_rail' or t.get('light_rail')=='yes' or 'lrt' in n: return 'LRT'
    if 'whoosh' in n or 'cepat' in n or t.get('highspeed')=='yes': return 'KCIC'
    if t.get('station')=='monorail' or t.get('railway')=='halt' and 'airport' in n: return 'Lainnya'
    return 'KRL'
s['moda']=s.tags.map(moda); s=s[s.moda.isin(['MRT','LRT','KRL'])]
s['k']=s.name.str.lower().str.replace(r'^stasiun ','',regex=True).str.strip()+s.moda
s=s.drop_duplicates('k')
st=[[n,m,r5(g.x),r5(g.y)] for n,m,g in zip(s.name,s.moda,s.geometry)]
js('stasiun.json',st); print('stasiun',len(st))
sU=U(s)

# ---------- halte TJ (DKI+2km) ----------
h=dedupe(P[(P.cat=='halte')&P.within(dki2)].copy(),80)
brt=h.tags.map(lambda t:t.get('public_transport')=='station' or t.get('amenity')=='bus_station' or 'brt' in (t.get('bus','')+t.get('network','')).lower())
js('halte.json',[[r5(g.x),r5(g.y),n,int(b)] for g,n,b in zip(h.geometry,h.name,brt)]); print('halte',len(h))
hU=U(h)

# ---------- sekolah & faskes (DKI+2km) ----------
JEN=['TK/PAUD','SD','SMP','SMA/SMK','Lainnya']
sc=dedupe(P[(P.cat=='sekolah')&P.within(dki2)&(P.name!='')].copy())
def jen(n,t):
    n=n.upper()
    if t.get('amenity')=='kindergarten' or n.startswith(('TK','PAUD','KB ','RA ')): return 0
    if n.startswith(('SD','MI ','MIN ')): return 1
    if n.startswith(('SMP','MTS')): return 2
    if n.startswith(('SMA','SMK','MA ','MAN ')): return 3
    return 4
sc['j']=[jen(n,t) for n,t in zip(sc.name,sc.tags)]
js('sekolah.json',[[r5(g.x),r5(g.y),j,n] for g,j,n in zip(sc.geometry,sc.j,sc.name)]); print('sekolah',len(sc))
fk=dedupe(P[(P.cat=='faskes')&P.within(dki2)&(P.name!='')].copy())
def jf(n,t):
    a=t.get('amenity') or t.get('healthcare'); n=n.lower()
    if a=='hospital' or n.startswith(('rs ','rsu','rumah sakit','rsia')): return 0
    if 'puskesmas' in n: return 1
    return 2
fk['j']=[jf(n,t) for n,t in zip(fk.name,fk.tags)]
js('faskes.json',[[r5(g.x),r5(g.y),j,n] for g,j,n in zip(fk.geometry,fk.j,fk.name)]); print('faskes',len(fk))
scU,fkU=U(sc),U(fk)

# ---------- kandidat gedung (DKI) ----------
g=G[(G.cat=='gedung')&(G.name!='')].copy()
gU=U(g); g['tapak']=gU.area.round(); g['geometry']=g.geometry.representative_point()
g=g[g.within(dki)]
g['lantai']=pd.to_numeric(T(g,'building:levels'),errors='coerce')
g['kep']=['pemerintah' if (t.get('office')=='government' or t.get('building')=='government' or t.get('government')) else 'swasta' for t in g.tags]
g=g.sort_values('tapak',ascending=False).drop_duplicates('name')
bad='paroki|pbsi|mori tower|museum|d/h |dewan perwakilan|majelis permusyawaratan|gedung nusantara|samsat|satpas|walikota|wali kota|suku dinas|sudin |dinas |ambulans|gawat darurat|kpp |kantor pelayanan pajak|bea dan cukai|kanwil|kantor wilayah|polda|instalasi|kantor lurah|kelurahan|kantor camat|kecamatan|kantor rw|kantor rt|balai rw|pos |polsek|polres|koramil|kodim|puskesmas|sekolah|masjid|gereja|kua |kantor desa|istana|dpr|mpr|mahkamah|kedutaan|embassy|bank indonesia|kpu'
g=g[~g.name.str.lower().str.contains(bad)]
x,y=g.geometry.x,g.geometry.y
prem=(x.between(106.803,106.817)&y.between(-6.232,-6.219))|(x.between(106.821,106.833)&y.between(-6.236,-6.224))|(((x-106.8272)**2+(y+6.1754)**2)**.5<0.011)
g=g[~prem]
gU=U(g)
near=gpd.sjoin_nearest(gU[['geometry']],sU[['name','moda','geometry']],how='left',distance_col='d')
near=near[~near.index.duplicated()]
g['st_d']=near.d.round(); g=g[(g.st_d<=1000)&((g.tapak>=500)|(g.lantai>=4))]
gU=U(g)
kecJ=gpd.sjoin(g[['geometry']],kec[['name','kota','geometry']].rename(columns={'name':'kec'}),how='left',predicate='within')
kecJ=kecJ[~kecJ.index.duplicated()]
kelJ=gpd.sjoin(g[['geometry']],kel[['name','geometry']].rename(columns={'name':'kel'}),how='left',predicate='within')
kelJ=kelJ[~kelJ.index.duplicated()]
out=[]
for i,r in gU.iterrows():
    p=r.geometry; ds=sU.distance(p).values; o=np.argsort(ds)[:2]
    dsc=scU.distance(p).values; dfk=fkU.distance(p).values; dh=hU.distance(p).values
    def nearest(df,d,mask):
        m=np.where(mask)[0]
        if not len(m): return None
        k=m[np.argmin(d[m])]; return [df.name.iloc[k],int(d[k])]
    lv=g.lantai[i]; tp=g.tapak[i]; komp=tp>8000
    gfa=tp*0.4*4 if komp else tp*(lv if pd.notna(lv) else 4)
    out.append(dict(id=g.osm[i],nama=g.name[i],kep=g.kep[i],kota=(kecJ.kota[i] or '').replace('Jakarta ','') if isinstance(kecJ.kota[i],str) else '',
      kec=kecJ.kec[i] if isinstance(kecJ.kec[i],str) else '',kel=kelJ.kel[i] if isinstance(kelJ.kel[i],str) else '',
      lantai=None if pd.isna(lv) else int(lv),kompleks=bool(komp),tapak=int(tp),unit=int(round(gfa*0.5*0.65/30/10)*10),
      lon=r5(g.geometry[i].x),lat=r5(g.geometry[i].y),
      st=[[s.name.iloc[k],s.moda.iloc[k],int(ds[k])] for k in o],
      halte500=int((dh<=500).sum()),
      sk=[int(((dsc<=1000)&(sc.j.values==j)).sum()) for j in range(4)],
      skN=[nearest(sc,dsc,sc.j.values==j) for j in range(4)],
      fk=[int(((dfk<=2000)&(fk.j.values==j)).sum()) for j in range(3)],
      fkN=[nearest(fk,dfk,fk.j.values==j) for j in range(2)]))
K=pd.DataFrame(out)
# pilihan awal tampil (bisa diubah tim di Sheet tab Kandidat)
JAKSEL={'Kementerian Pekerjaan Umum dan Perumahaan Rakyat','Kementerian Desa, Pembangunan Daerah Tertinggal, Dan Transmigrasi RI','Badan Pengembangan Sumber Daya Manusia Kementerian Dalam Negeri','Kementerian Pendidikan dan Kebudayaan Direktorat Jendral Pendidikan Dasar dan Menengah','Sekretarian Negara Republik Indonesia Pusat Pendidikan dan Pelatihan','Kementrian PU dan Perumahan Rakyat','Kementerian Pertanian Direktorat Jenderal Tanaman Pangan','Pusat Pendidikan dan Pelatihan Badan Pusat Statistik','Gedung Aneka Tambang','Kementerian Koperasi Dan UKM Republik Indonesia','Kementerian Agraria dan Tata Ruang','Wisma Staco','Menara MTH','Wisma Korindo','Metropolitan Tower','Wisma Iskandarsyah'}
lx,ly=K.lon,K.lat
cbd=((lx.between(106.812,106.830)&ly.between(-6.215,-6.180))|(lx.between(106.825,106.840)&ly.between(-6.240,-6.205)))
pus=K.nama.str.contains(r'(?i)^(?:kementerian|kementrian|badan|direktorat|lembaga|pusat|pusdiklat|balai besar|gedung|wisma|graha|menara)')
K['prio']=K.unit*(1.3-K.st.map(lambda s:s[0][2])/1000)*(pus*1.0+0.3)
tamp=list(K[K.nama.isin(JAKSEL)].id)
for kt,df in K[(K.kota!='Selatan')&~cbd&(K.unit>=80)].groupby('kota'):
    df=df.sort_values('prio',ascending=False)
    tamp+=list(pd.concat([df[df.kep=='pemerintah'].head(5),df[df.kep=='swasta'].head(3)]).id)
K['tampil']=K.id.isin(tamp)
print('kandidat',len(K),'tampil',K.tampil.sum(),K[K.tampil].kota.value_counts().to_dict())
js('kandidat.json',json.loads(K.drop(columns='prio').to_json(orient='records',force_ascii=False)))
import os; os.makedirs('pipeline/out',exist_ok=True)
K.assign(stasiun_terdekat=K.st.map(lambda s:s[0][0]),jarak_stasiun_m=K.st.map(lambda s:s[0][2]),tampil=K.tampil.map({True:'ya',False:'tidak'}),nama_tampil=K.nama,catatan='')[
 ['id','tampil','nama_tampil','nama','kep','kota','kec','kel','lantai','tapak','unit','stasiun_terdekat','jarak_stasiun_m','lon','lat','catatan']].sort_values(['tampil','kota'],ascending=[True,True]).to_csv('pipeline/out/kandidat_untuk_sheet.csv',index=False)

# ---------- gazetteer pencarian ----------
po=P[(P.cat.isin(['poi','stasiun','gedung']))&(P.name.str.len()>2)&P.within(dki2)].copy()
def kat(t):
    if t.get('railway') or t.get('public_transport')=='station': return 'Stasiun'
    if t.get('office') or t.get('building') in ('office','government'): return 'Kantor'
    if t.get('shop')=='mall': return 'Mal'
    if t.get('amenity') in ('university','college'): return 'Kampus'
    if t.get('amenity')=='hospital': return 'Rumah sakit'
    if t.get('place'): return 'Kawasan'
    if t.get('tourism') or t.get('leisure'): return 'Tempat umum'
    return 'Tempat'
po['k']=po.tags.map(kat); po=dedupe(po,150)
js('tempat.json',[[n,k,r5(g.x),r5(g.y)] for n,k,g in zip(po.name,po.k,po.geometry)]); print('tempat',len(po))
