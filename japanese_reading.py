import sys, re, threading
from pathlib import Path
from functools import lru_cache
project=Path(__file__).resolve().parent
dependencies=project/'.reading-libs'
if not dependencies.is_dir():dependencies=project/'storesimJP-main'/'.reading-libs'
sys.path.insert(0,str(dependencies))
from janome.tokenizer import Tokenizer
kanji=re.compile(r'[一-鿿々]')
special={'レジ袋':'レジぶくろ','買い物袋':'かいものぶくろ','紙袋':'かみぶくろ','ビニール袋':'ビニールぶくろ','次の方':'つぎのかた','お釣り':'おつり','申込用紙':'もうしこみようし','一枚':'いちまい','一つ':'ひとつ','お会計':'おかいけい','発券':'はっけん','唐揚げ':'からあげ','竜田揚げ':'たつたあげ','肉まん':'にくまん','お預かり':'おあずかり','結構':'けっこう','お温め':'おあたため','温め':'あたため','お渡し':'おわたし'}
split=re.compile(r'(\[[^\]]*\]|[0-9]+円|'+'|'.join(sorted(special,key=len,reverse=True))+')')
tokenizer=Tokenizer()
mutex=threading.Lock()
def yen(n):
    digits=['','いち','に','さん','よん','ご','ろく','なな','はち','きゅう']
    if n==0:return 'れいえん'
    if n>=10000:return str(n)+'えん'
    a,b,c,d=map(int,f'{n:04d}')
    return (['','せん','にせん','さんぜん','よんせん','ごせん','ろくせん','ななせん','はっせん','きゅうせん'][a]+
            ['','ひゃく','にひゃく','さんびゃく','よんひゃく','ごひゃく','ろっぴゃく','ななひゃく','はっぴゃく','きゅうひゃく'][b]+
            (('' if c==1 else digits[c])+'じゅう' if c else '')+digits[d]+'えん')
@lru_cache(maxsize=1024)
def reading(text):
    result=[]
    with mutex:
        for part in split.split(text):
            if part in special:result.append(special[part])
            elif re.fullmatch(r'[0-9]+円',part):result.append(yen(int(part[:-1])))
            elif part.startswith('[') or not kanji.search(part):result.append(part)
            else:
                for t in tokenizer.tokenize(part):
                    if t.surface=='袋':result.append('ふくろ')
                    elif kanji.search(t.surface) and t.reading!='*':
                        result.append(''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in t.reading))
                    else:result.append(t.surface.replace('袋','ふくろ'))
    return ''.join(result)
