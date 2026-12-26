"""Loopback-only bridge for the character editor and night shift."""
from japanese_reading import reading
import time, hashlib, http.server, json, math, os, pathlib, re, shutil, subprocess, tempfile, threading, unicodedata, uuid
import urllib.parse, urllib.request, webbrowser

P=pathlib.Path
cache=P.home()/'Library'/'Caches'/'ParttimeVoices'
project=P(__file__).resolve().parent
assets=project/'storesimJP-main' if not (project/'characters').is_dir() and (project/'storesimJP-main'/'characters').is_dir() else project
library=assets/'characters'
library.mkdir(exist_ok=True)
scenarios=library/'scenarios'
original_name='原始劇本'
scenario_paths={}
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
                if not line or not line.get('text'):continue
                kind=line.get('type')
                spoken_question=kind=='que' and script.get('questionType') in ('grammar','vocabulary','comprehension')
                if spoken_question or (not kind and not line.get('player')):
                    yield 'guest:'+p['id'],line['text'].strip()

def clean_removed(before,after,root):
    removed=set(linked_audio(before))-set(linked_audio(after))
    deleted={p['id'] for p in before}-{p['id'] for p in after}
    if not removed and not deleted:return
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

def read_roster(path):
    return json.loads(path.read_text(encoding='utf8'))

def name_key(name):
    return unicodedata.normalize('NFC',name).casefold()

def valid_scenario_name(name):
    return (isinstance(name,str) and 0<len(name.strip())<=60 and not name.endswith('.')
            and not re.search(r'[<>:"/\\|?*\x00-\x1f]',name)
            and not re.fullmatch(r'CON|PRN|AUX|NUL|(?:COM|LPT)[0-9¹²³]',name.split('.')[0].rstrip(),re.I))

def load_scenarios():
    scenarios.mkdir(exist_ok=True)
    original=scenarios/(original_name+'.json')
    legacy=library/'roster.json'
    if not original.exists() and legacy.is_file():atomic(original,legacy.read_bytes())
    paths={'':original}
    used={name_key(original_name)}
    for path in sorted(scenarios.glob('*.json')):
        used.add(name_key(path.stem))
        if path==original or path.is_symlink() or not path.is_file():continue
        state=read_roster(path)
        if not isinstance(state,dict):continue
        scenario=state.get('scenarioId')
        if isinstance(scenario,str) and re.fullmatch(r'[0-9a-f]{32}',scenario):paths[scenario]=path
    for path in sorted(scenarios.glob('*/roster.json')):
        scenario=path.parent.name
        if scenario in paths or not re.fullmatch(r'[0-9a-f]{32}',scenario) or path.parent.is_symlink():continue
        state=read_roster(path)
        base=state.get('name')
        if not valid_scenario_name(base):base='劇本副本'
        name=base
        number=2
        while name_key(name) in used:
            suffix=f' ({number})'
            name=base[:60-len(suffix)]+suffix
            number+=1
        target=scenarios/(name+'.json')
        state.update(name=name,scenarioId=scenario)
        atomic(path,json.dumps(state,ensure_ascii=False,indent=2).encode())
        os.replace(path,target)
        paths[scenario]=target
        used.add(name_key(name))
    scenario_paths.clear()
    scenario_paths.update(paths)

def scenario_list():
    return [{'id':scenario,'name':path.stem} for scenario,path in scenario_paths.items()]

def long_path(path):
    if os.name!='nt':return path
    absolute=str(path.absolute())
    if absolute.startswith('\\\\?\\'):return path
    if absolute.startswith('\\\\'):return P('\\\\?\\UNC\\'+absolute[2:])
    return P('\\\\?\\'+absolute)

def scenario_audio(scenario):
    return long_path(scenarios/scenario if scenario else library)/'audio'

class ScenarioNameError(ValueError):
    pass

class ScenarioCopyError(OSError):
    pass

def create_scenario(state,name,source=None):
    name=name.strip() if isinstance(name,str) else ''
    if not valid_scenario_name(name):
        raise ScenarioNameError('請輸入 1 到 60 字的劇本名稱，並使用可作為檔名的文字。')
    used={name_key(path.stem) for path in scenarios.glob('*.json')}
    if name_key(name)==name_key(original_name) or name_key(name) in used:
        raise ScenarioNameError('已有同名劇本，請換一個名稱。')
    scenario=uuid.uuid4().hex
    database=scenarios/(name+'.json')
    saved={**state,'name':name,'revision':1,'scenarioId':scenario}
    encoded=json.dumps(saved,ensure_ascii=False,indent=2).encode()
    if source is not None and source.is_dir():
        with lock:
            with tempfile.TemporaryDirectory(dir=long_path(scenarios)) as tmp:
                staged=P(tmp)/'scenario'
                destination=scenario_audio(scenario).parent
                shutil.copytree(source,staged/'audio')
                os.replace(staged,destination)
                try:atomic(database,encoded)
                except OSError:
                    os.replace(destination,staged)
                    raise
    else:atomic(database,encoded)
    scenario_paths[scenario]=database
    return {'id':scenario,'state':{**saved,'scenarios':scenario_list()}}

def roster(action,data):
    with db_lock:
        list_scenarios=action=='/library' and (data.get('editor') or data.get('picker'))
        if not scenario_paths or list_scenarios:load_scenarios()
        scenario=data.get('scenario','')
        database=scenario_paths[scenario]
        empty={'people':[], 'player':{}, 'revision':0}
        state=read_roster(database) if database.exists() else empty
        if action=='/library':return {**state,'scenarios':scenario_list()} if list_scenarios else state
        if action=='/new-scenario':return create_scenario(empty,data.get('name'))
        if action=='/copy-scenario':
            try:return create_scenario(state,data.get('name'),scenario_audio(scenario))
            except OSError as error:
                raise ScenarioCopyError('無法複製劇本或音檔。請確認劇本資料夾可寫入，且磁碟空間足夠。') from error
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
        if scenario and action in ('/people','/player'):clean_removed(before,state['people'],scenario_audio(scenario))
        return state
api='http://127.0.0.1:8080/v1/'
origin='http://127.0.0.1:8765'
files={'dialogues.json','scripts.js','script-editor.js','library.js','random.html','parttime1.html','editor.js','cast.js','voices.js','voice-editor.js','voice.css','night.js','night.css','backgroung.jpeg','background/1.jpeg'}
files.update(p.relative_to(assets).as_posix() for p in (library/'body').glob('*.png'))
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
    scenario=data.get('scenario','')
    with db_lock:
        if not scenario_paths:load_scenarios()
        if scenario not in scenario_paths:raise ValueError()
    folder=scenario_audio(scenario)/('player' if owner=='player' else key(owner))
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
        static_root=assets if path.startswith(('/item/','/background/','/characters/body/')) else project
        item_png=(
            re.fullmatch(r'/item/[A-Za-z0-9_-]+\.png',path)
            and (static_root/path[1:]).resolve().parent==static_root/'item'
        )
        audio_wav=re.fullmatch(r'/characters/(?:scenarios/[0-9a-f]{32}/)?audio/(?:player|[0-9a-f]{64})/[0-9a-f]{64}\.wav',path)
        if audio_wav:
            static_root=long_path(assets)
            target=static_root/path[1:]
            if target.resolve()!=target or not target.is_file():
                self.send_error(404);return
        if path[1:] not in files and not item_png and not audio_wav:
            self.send_error(404);return
        previous=self.directory
        self.directory=str(static_root)
        try:return super().send_head()
        finally:self.directory=previous
    def do_POST(self):
        if self.headers.get('Origin')!=origin or self.headers.get('Host')!='127.0.0.1:8765' or self.headers.get_content_type()!='application/json':
            self.send_error(403);return
        status=200
        try:
            n=int(self.headers['Content-Length'])
            if not 0<n<=8*1024*1024:raise ValueError()
            data=json.loads(self.rfile.read(n))
            if self.path in ('/library','/migrate','/people','/player','/copy-scenario','/new-scenario'):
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
        except ScenarioNameError as error:
            status=400
            result=json.dumps({'error':str(error)},ensure_ascii=False).encode()
            mime='application/json'
        except ScenarioCopyError as error:
            print('複製劇本',error.__cause__,flush=True)
            status=500
            result=json.dumps({'error':f'{error}（{error.__cause__}）'},ensure_ascii=False).encode()
            mime='application/json'
        except Exception as error:
            print('角色管理服務',self.path,error,flush=True)
            if self.path!='/copy-scenario':
                self.send_error(503);return
            status=500
            result=json.dumps({'error':f'複製劇本失敗（{type(error).__name__}: {error}）'},ensure_ascii=False).encode()
            mime='application/json'
        self.send_response(status if result else 204)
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
