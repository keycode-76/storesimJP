"""Loopback-only bridge for the character editor and night shift."""
from japanese_reading import reading
import time, hashlib, http.server, json, math, os, pathlib, re, subprocess, tempfile, threading
import urllib.parse, urllib.request, webbrowser

P=pathlib.Path
cache=P.home()/'Library'/'Caches'/'ParttimeVoices'
library=P(__file__).resolve().parent/'characters'
library.mkdir(exist_ok=True)
database=library/'roster.json'
db_lock=threading.Lock()
def atomic(path,data):
    with tempfile.TemporaryDirectory(dir=path.parent) as temp:
        f=P(temp)/'new'
        f.write_bytes(data)
        os.replace(f,path)
def linked_audio(people):
    for p in people:
        for scene in (p.get('story') or {}).get('scenes',[]):
            if scene.get('jp'):yield 'guest:'+p['id'],scene['jp'].strip()
            if scene.get('addProduct'):yield 'guest:'+p['id'],'見つかりました。'
            for answer in scene.get('answers',[]):
                if answer.get('addProduct'):
                    yield 'guest:'+p['id'],(answer.get('returnText') or '見つかりました。').strip()
        for script in p.get('scripts',[]):
            for line in script.get('lines',[]):
                if line and line.get('text'):
                    owner='player' if line.get('player') else 'guest:'+p['id']
                    yield owner,line['text'].strip()

def clean_removed(before,after):
    removed=set(linked_audio(before))-set(linked_audio(after))
    deleted={p['id'] for p in before}-{p['id'] for p in after}
    if not removed and not deleted:return
    root=library/'audio'
    with lock:
        paths={root/('player' if who=='player' else key(who))/key(text) for who,text in removed}
        for pid in deleted:
            folder=root/key('guest:'+pid)
            if folder.is_symlink():continue
            for meta in folder.glob('*.json'):
                if len(meta.stem)==64:paths.add(meta.with_suffix(''))
        for stem in paths:
            if stem.parent.is_symlink():continue
            for suffix in ('.wav','.json'):
                stem.with_suffix(suffix).unlink(missing_ok=True)
        for pid in deleted:
            try:(root/key('guest:'+pid)).rmdir()
            except OSError:pass

def roster(action,data):
    with db_lock:
        state=json.loads(database.read_text(encoding='utf8')) if database.exists() else {'people':[], 'player':{}, 'revision':0}
        if action=='/library':return state
        before=state['people']
        if action=='/migrate' and database.exists():return state
        if action!='/migrate' and data.get('revision')!=state['revision']:
            raise ValueError('角色名單已有變更，請重新載入')
        if action in ('/migrate','/people') or (action=='/player' and 'people' in data):
            people=data['people']
            if not isinstance(people,list) or any(not isinstance(c.get('id'),str) or not c['id'] or not isinstance(c.get('look'),dict) or not isinstance(c.get('name'),str) or not isinstance(c.get('active'),bool) for c in people):raise ValueError()
            if len({c['id'] for c in people})!=len(people):raise ValueError()
            state['people']=people
        if action in ('/migrate','/player'):
            if not isinstance(data['player'],dict):raise ValueError()
            state['player']=data['player']
        state['revision']+=1
        atomic(database,json.dumps(state,ensure_ascii=False,indent=2).encode())
        if action in ('/people','/player'):clean_removed(before,state['people'])
        return state
api='http://127.0.0.1:8080/v1/'
origin='http://127.0.0.1:8765'
files={'dialogues.json','scripts.js','script-editor.js','library.js','random.html','parttime1.html','editor.js','cast.js','voices.js','voice-editor.js','voice.css','night.js','night.css','backgroung.jpeg','background/1.jpeg'}
files.update(p.as_posix() for p in P('characters/body').glob('*.png'))
lock=threading.Lock()
progress={}
def update(job,percent,label):
    if job:
        now=time.monotonic()
        for k,entry in list(progress.items()):
            if now-entry[0]>1800:progress.pop(k,None)
        progress[job]=(now,percent,label)
def key(data):
    return hashlib.sha256(json.dumps(data,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
# Normalize final speech only, after any rate or pitch changes.
loudness_version='ebu-r128-v1'
def level_audio(source,dest):
    subprocess.run(['/opt/homebrew/bin/ffmpeg','-nostdin','-loglevel','error','-y',
                    '-i',str(source),'-af','loudnorm=I=-16:TP=-1.5:LRA=7',
                    '-ar','44100','-ac','1','-c:a','pcm_s16le',str(dest)],
                   check=True,timeout=45)
    audio=dest.read_bytes()
    if len(audio)<=44 or audio[:4]!=b'RIFF':raise ValueError('無效的音檔')
    return audio

def save_clip(path,stamp,leveled,audio,info):
    info.update(loudness=loudness_version,digest=hashlib.sha256(audio).hexdigest())
    os.replace(leveled,path)
    atomic(stamp,json.dumps(info,ensure_ascii=False).encode())

def make(data):
    text=data['text'].strip()
    ref=data.get('ref','')
    seed=int(data.get('seed',42))
    if not text or len(text)>360 or len(ref)>255 or not 0<=seed<2147483648:raise ValueError()
    prompt=data.get('prompt','').strip()
    if len(prompt)>160:raise ValueError()
    if prompt and not (prompt.startswith('[') and prompt.endswith(']')):
        prompt='['+prompt.strip('[] ')+']'
    pronunciation=reading(text)
    spoken=(prompt+' '+pronunciation) if prompt else pronunciation
    req=dict(text=spoken,format='wav',streaming=False,normalize=False,seed=seed)
    if ref:req['reference_id']=ref
    raw=cache/(key(req)+'.wav')
    pitch=float(data['pitch'])
    rate=float(data['rate'])
    if not (-12<=pitch<=12 and .6<=rate<=1.5):raise ValueError()
    owner=data['owner']
    if not isinstance(owner,str) or not owner or len(owner)>512:raise ValueError()
    folder=library/'audio'/('player' if owner=='player' else key(owner))
    # Stable path per character and rendered sentence, regardless of seed or pitch.
    out=folder/(key(text)+'.wav')
    stamp=out.with_suffix('.json')
    native_male=data.get('gender')=='male' and not ref
    speaker=data.get('maleVoice','Reed')
    if speaker not in ('Reed','Eddy','Rocko','Grandpa'):raise ValueError('無效的日文男聲')
    signature=key([f'mac-ja-{speaker}-v1',pronunciation,pitch,rate]) if native_male else key([req,pitch,rate])
    def existing(locked=False):
        if data.get("force"):return None
        if stamp.exists() and out.exists():
            info=json.loads(stamp.read_text(encoding='utf8'))
            valid={signature}
            # Existing recordings stay playable until replaced in the editor.
            if data.get('cached'):
                original=dict(req,text=(prompt+' '+text) if prompt else text)
                valid.add(key([f'mac-ja-{speaker}-v1',text,pitch,rate]) if native_male else key([original,pitch,rate]))
            if info.get('signature') in valid:
                content=out.read_bytes()
                if hashlib.sha256(content).hexdigest()==info.get('digest'):return content
        return None
    hit=existing()
    if hit or data.get('cached'):return hit
    folder.mkdir(parents=True,exist_ok=True)
    legacy=cache/(signature+'.wav')
    job=data.get('job')
    update(job,5,'排隊中')
    with lock:
        hit=existing(True)
        if hit:return hit
        with tempfile.TemporaryDirectory(dir=folder) as tmp:
            tmp=P(tmp)
            temp_path=tmp/'clip.wav'
            if not data.get("force") and not out.exists() and legacy.exists():
                temp_path.write_bytes(legacy.read_bytes())
            else:
                update(job,15,'生成日文語音')
                if native_male:
                    raw=tmp/'male.aiff'
                    script=tmp/'speech.txt'
                    script.write_text(pronunciation,encoding='utf-8')
                    subprocess.run(['/usr/bin/say','-v',f'{speaker} (Japanese (Japan))','-o',str(raw),'-f',str(script)],
                                   check=True,timeout=80)
                elif data.get("force") or not raw.exists():
                    r=urllib.request.Request(api+'tts',json.dumps(req).encode(),{'Content-Type':'application/json','Accept':'audio/wav'})
                    with urllib.request.urlopen(r,timeout=300) as f:audio=f.read()
                    if audio[:4]!=b'RIFF':raise ValueError()
                    raw=tmp/'source.wav'
                    raw.write_bytes(audio)
                update(job,80,'處理音調與語速')
                factor=2**(pitch/12)
                filters=f'aresample=44100,asetrate={round(44100*factor)},aresample=44100,atempo={math.sqrt(rate/factor)},atempo={math.sqrt(rate/factor)}'
                subprocess.run(['/opt/homebrew/bin/ffmpeg','-loglevel','error','-y','-i',str(raw),'-af',filters,str(temp_path)],check=True,timeout=30)
            update(job,90,'統一配音響度')
            leveled=tmp/'leveled.wav'
            content=level_audio(temp_path,leveled)
            update(job,96,'儲存音檔')
            save_clip(out,stamp,leveled,content,dict(owner=owner,text=text,reading=pronunciation,prompt=prompt,signature=signature))
            return content

class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
    def send_head(self):
        path=urllib.parse.urlsplit(self.path).path
        item_png=(
            re.fullmatch(r'/item/[A-Za-z0-9_-]+\.png',path)
            and P(self.directory,path[1:]).resolve().parent==P(self.directory).resolve()/'item'
        )
        if path[1:] not in files and not item_png:
            self.send_error(404);return
        return super().send_head()
    def do_POST(self):
        if self.headers.get('Origin')!=origin or self.headers.get('Host')!='127.0.0.1:8765' or self.headers.get_content_type()!='application/json':
            self.send_error(403);return
        try:
            n=int(self.headers['Content-Length'])
            if not 0<n<=8*1024*1024:raise ValueError()
            data=json.loads(self.rfile.read(n))
            if self.path in ('/library','/migrate','/people','/player'):
                result=json.dumps(roster(self.path,data),ensure_ascii=False).encode()
                mime='application/json'
            elif self.path=='/progress':
                state=progress.get(data.get('job'),(0,2,'送出請求'))
                result=json.dumps(state[1:]).encode()
                mime='application/json'
            elif self.path=='/voices':
                with urllib.request.urlopen(urllib.request.Request(api+'references/list',headers={'Accept':'application/json'}),timeout=5) as f:
                    result=json.dumps(json.load(f).get('reference_ids',[])).encode()
                mime='application/json'
            elif self.path=='/speak':
                result=make(data);mime='audio/wav'
            else:self.send_error(404);return
        except Exception as error:
            print('語音服務',error);self.send_error(503);return
        self.send_response(200 if result else 204)
        self.send_header('Content-Type',mime)
        self.send_header('Content-Length',str(len(result or b'')));self.end_headers()
        if result:self.wfile.write(result)

if __name__=='__main__':
    os.chdir(P(__file__).resolve().parent)
    try:server=http.server.ThreadingHTTPServer(('127.0.0.1',8765),Handler)
    except OSError:print('請先關閉原本的角色管理終端機，再重新啟動。')
    else:
        print('使用期間請保留此視窗。按 Control+C 結束。')
        webbrowser.open(origin+'/random.html')
        with server:
            try:server.serve_forever()
            except KeyboardInterrupt:pass
