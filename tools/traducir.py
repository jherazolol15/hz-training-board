"""Traducción al inglés por tandas (contenido de data/).
  python3 tools/traducir.py saca <carpeta> <partes> <archivo de data/>...   crea <carpeta>/es1.json… con lo que falta
  python3 tools/traducir.py lote <carpeta> <letras> <partes>               siguiente tanda según ORDEN, hasta ese tamaño
  python3 tools/traducir.py revisa <carpeta> <n>                            compara es<n>.json con en<n>.json
  python3 tools/traducir.py une <carpeta>                                   pasa todos los en<n>.json a i18n/en/datos.json
Glosario obligatorio: tools/glosario.md. Avance: python3 tools/i18n.py"""
import json,sys,re,os,glob,subprocess
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(R)
ID=re.compile(r'[a-z0-9]+(-[a-z0-9]+)*'); a=sys.argv
lee=lambda f: json.load(open(f))
if len(a)<3: raise SystemExit(__doc__)
D=os.path.abspath(a[2])
ORDEN=['lecciones_of','lecciones_def','lecciones_es','lecciones_tr','x/l06-errores','x/l07-errores','x/l08-errores','x/l09-errores','x/l11-preguntas','x/l12-preguntas','categorias','contexto','consejos','recursos','x/l02-masterclass','x/l03-masterclass','x/v01-videos','x/v02-videos','x/v03-videos','x/v04-videos','x/i01-investigacion','x/i02-investigacion','x/i03-investigacion','x/i04-investigacion','x/i05-investigacion']
falta=lambda f: json.loads(subprocess.check_output([sys.executable,'tools/i18n.py',f]))
def reparte(L,N):
    os.makedirs(D,exist_ok=True); tot=sum(map(len,L)); n=k=0; c=[[]]
    for x in L:
        if n>tot*(k+1)/N and k<N-1: k+=1; c.append([])
        c[-1].append(x); n+=len(x)
    for i,p in enumerate(c,1): json.dump(p,open(f'{D}/es{i}.json','w'),ensure_ascii=False,indent=0); print(i,len(p),'textos',sum(map(len,p)),'letras')
if a[1]=='lote':
    v={}; t=0; M=int(a[3]); todos=[f'data/{x}.json' for x in ORDEN]; todos+=sorted(set(glob.glob('data/**/*.json',recursive=True))-set(todos)-{'data/x/index.json','data/x/l01-recursos.json'})
    for f in todos:
        q=[x for x in falta(f) if x not in v]; u=0
        for x in q:
            if t>=M: break
            v[x]=1; t+=len(x); u+=1
        if u: print(f,u,'de',len(q))
        if t>=M: break
    if t<400: print('TODO LISTO: no queda contenido por traducir'); print(list(v))
    else: reparte(list(v),int(a[4]))
elif a[1]=='saca':
    v={}
    for f in a[4:]:
        for x in falta(f): v[x]=1
    reparte(list(v),int(a[3]))
elif a[1]=='revisa':
    e,g=lee(f'{D}/es{a[3]}.json'),lee(f'{D}/en{a[3]}.json'); bad=0
    if len(e)!=len(g): raise SystemExit(f'ERROR: longitudes distintas {len(e)} {len(g)}')
    cod=r'\b(?:POR|LD|LI|DCD|DCI|DC|ED|EI|CAD|CAI|MD|MI|R\d+|RPOR|RLD|RLI|RDCD|RDCI|RED|REI|Z\d[AB]?)\b'
    for i,(x,y) in enumerate(zip(e,g)):
        q=[]
        if sorted(re.findall(r'\d+',re.sub(r'l[ií]neas? de [345]','',x,flags=re.I)))!=sorted(re.findall(r'\d+',y)): q.append('números')
        if sorted(re.findall(cod,x))!=sorted(re.findall(cod,y)): q.append('códigos')
        if re.search(r'\b(el|los|las|del|con|para|una)\b',re.sub(r'\([^)]*\)','',y)): q.append('¿español?')
        if not y.strip(): q.append('vacío')
        if len(y)<.55*len(x) and len(x)>60: q.append('muy corto')
        if q: bad+=1; print(i,q,'|',x[:110],'=>',y[:110])
    print('revisar:',bad,'de',len(e))
elif a[1]=='une':
    p='i18n/en/datos.json'; d=lee(p); n=0
    for f in sorted(glob.glob(D+'/es*.json')):
        g=f.replace('/es','/en')
        if not os.path.exists(g): print('sin traducir:',f); continue
        e,t=lee(f),lee(g); assert len(e)==len(t),f
        for x,y in zip(e,t):
            if y.strip(): d[x]=y; n+=1
    json.dump(dict(sorted(d.items())),open(p,'w'),ensure_ascii=False,indent=1); print(n,'textos incorporados')
else: raise SystemExit(__doc__)
