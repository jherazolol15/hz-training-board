"""Avance de la traducción al inglés.  python3 tools/i18n.py [archivo de data/ para listar lo que falta en JSON]"""
import json,glob,os,re,sys
os.chdir(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TEC={'id','k','r','t','c','url','yt','tipo','clase','rol','estado','momento','modelo','carga','solidez','area','color'}
D=json.load(open('i18n/en/datos.json'))
def saca(o,k='',out=None):
    out={} if out is None else out
    if isinstance(o,dict):
        for a,b in o.items(): saca(b,a,out)
    elif isinstance(o,list):
        for b in o: saca(b,k,out)
    elif isinstance(o,str) and (k not in TEC or (k=='t' and re.match('[A-ZÁÉÍÓÚÑ¿]',o))) and not o.startswith('http') and re.search(r'[a-záéíóúñ]{3}',o): out[o]=1
    return out
fs=sys.argv[1:] or sorted(glob.glob('data/**/*.json',recursive=True)); T=H=0; vivos=set()
for f in fs:
    s=saca(json.load(open(f))); n=sum(map(len,s)); y=sum(len(x) for x in s if x in D); T+=n; H+=y; vivos|=set(s)
    if len(sys.argv)>1: print(json.dumps([x for x in s if x not in D],ensure_ascii=False,indent=0))
    else: print(f'{y*100//max(n,1):4d} %  {f}')
if len(sys.argv)==1: print(f'TOTAL {H*100/T:.1f} % · interfaz: {len(json.load(open("i18n/en/ui.json")))} textos · sin uso en datos: {len(set(D)-vivos)}')
