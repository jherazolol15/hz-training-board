"""Avance de la traducción al inglés.  python3 tools/i18n.py [archivo de data/ para listar lo que falta en JSON]"""
import json,glob,os,re,sys
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEC={'id','k','r','t','c','url','yt','tipo','clase','rol','estado','momento','modelo','carga','solidez','area','color'}
D=json.load(open('i18n/en/datos.json'))
# títulos originales, autores y revistas no se traducen
NO={'v0':{'titulo','canal'},'i0':{'titulo_original','autores','revista','cita','doi','original'},'recursos':{'autor'},'consejos':{'autor','escuela'}}
no=lambda f: next((v for k,v in NO.items() if os.path.basename(f).startswith(k)),set())
def saca(o,k='',out=None,no=frozenset()):
    out={} if out is None else out
    if isinstance(o,dict):
        for a,b in o.items():
            if a not in no: saca(b,a,out,no)
    elif isinstance(o,list):
        for b in o: saca(b,k,out,no)
    elif isinstance(o,str) and (k not in TEC or (k=='t' and re.match('[A-ZÁÉÍÓÚÑ¿]',o))) and not o.startswith('http') and re.search(r'[a-záéíóúñ]{3}',o) and not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',o): out[o]=1
    return out
fs=sys.argv[1:] or sorted(f for f in glob.glob('data/**/*.json',recursive=True) if not f.endswith(('x/index.json','x/l01-recursos.json'))); T=H=0; vivos=set()
for f in fs:
    s=saca(json.load(open(f)),no=no(f)); n=sum(map(len,s)); y=sum(len(x) for x in s if x in D); T+=n; H+=y; vivos|=set(s)
    if len(sys.argv)>1: print(json.dumps([x for x in s if x not in D],ensure_ascii=False,indent=0))
    else: print(f'{y*100//max(n,1):4d} %  {f}')
if len(sys.argv)==1: print(f'TOTAL {H*100/T:.1f} % · interfaz: {len(json.load(open("i18n/en/ui.json")))} textos · sin uso en datos: {len(set(D)-vivos)}')
