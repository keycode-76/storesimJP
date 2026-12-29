"""Loopback-only bridge for the character editor and night shift."""
from japanese_reading import reading
import time, hashlib, http.server, json, math, os, pathlib, re, shutil, subprocess, sys, tempfile, threading, unicodedata, uuid
import urllib.parse, urllib.request, webbrowser

P=pathlib.Path
cache=P.home()/'Library'/'Caches'/'ParttimeVoices'
project=P(__file__).resolve().parent.parent
web=project/'web'
library=project/'data'
scenarios=library/'scenarios'
audio_root=library/'audio'
character_table=library/'characters.json'
trash=library/'trash'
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
            if script.get('qtype') in ('choice','truefalse'):
                if script.get('topic')=='listening' and isinstance(script.get('group'),str):
                    yield 'guest:'+p['id'],script['group'].strip()
                elif script.get('qtype')=='choice':
                    for question in (script.get('list') or [script]):
                        prompts=question.get('qns',[]) if isinstance(question,dict) else []
                        if isinstance(prompts,list) and prompts and all(isinstance(line,str) for line in prompts):
                            yield 'guest:'+p['id'],'\n'.join(prompts).strip()
                continue
            prompts=script.get('qns')
            if isinstance(prompts,list):
                for prompt in prompts:
                    if isinstance(prompt,str) and prompt:yield 'guest:'+p['id'],prompt.strip()
                continue
            lines=script.get('lines',[])
            questions=script.get('questions')
            question_type=script.get('questionType','checkout')
            spoken=question_type in ('grammar','vocabulary','comprehension')
            for index,line in enumerate(lines):
                if not line:continue
                if 'qns' in line:
                    question=(index in questions if isinstance(questions,list) else
                              question_type not in (None,'checkout') and index+1<len(lines)
                              and isinstance(lines[index+1],dict) and 'ans' in lines[index+1])
                    if (not question or spoken) and isinstance(line['qns'],str) and line['qns']:
                        yield 'guest:'+p['id'],line['qns'].strip()
                    continue
                if not line.get('text'):continue
                kind=line.get('type')
                if (kind=='que' and spoken) or (not kind and not line.get('player')):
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
    paths={'':legacy if not original.exists() and legacy.is_file() else original}
    for path in sorted(scenarios.glob('*.json')):
        if path==original or path.is_symlink() or not path.is_file():continue
        try:state=read_roster(path)
        except (OSError,ValueError):continue
        if not isinstance(state,dict) or 'questions' in state:continue
        scenario=state.get('scenarioId')
        if isinstance(scenario,str) and re.fullmatch(r'[0-9a-f]{32}',scenario):paths[scenario]=path
    for path in sorted(scenarios.glob('*/roster.json')):
        scenario=path.parent.name
        if scenario in paths or not re.fullmatch(r'[0-9a-f]{32}',scenario) or path.parent.is_symlink():continue
        try:state=read_roster(path)
        except (OSError,ValueError):continue
        if isinstance(state,dict):paths[scenario]=path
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
    return long_path(audio_root/'scenarios'/scenario if scenario else audio_root/'original')

class ScenarioNameError(ValueError):
    pass

class ScenarioCopyError(OSError):
    pass

def is_question_bank(data):
    def has_questions(row):
        if not isinstance(row,dict) or row.get('qtype') not in ('choice','truefalse') or not isinstance(row.get('topic'),str):
            return False
        children=row.get('list',[row])
        return isinstance(children,list) and bool(children) and all(
            isinstance(child,dict) and isinstance(child.get('qns'),list) and bool(child['qns'])
            for child in children)
    return isinstance(data,list) and bool(data) and all(has_questions(row) for row in data)

def has_playable_people(people):
    def has_script(script):
        if not isinstance(script,dict):return False
        if is_question_bank([script]):return True
        prompts=script.get('qns')
        if isinstance(prompts,list):
            return len(prompts)>=3 and all(isinstance(text,str) and text.strip() for text in prompts[:3])
        lines=script.get('lines')
        if not isinstance(lines,list):return False
        guests=[line.get('qns',line.get('text')) for line in lines if isinstance(line,dict)
                and 'ans' not in line and not line.get('type') and not line.get('player')]
        spoken=[text for text in guests if isinstance(text,str) and text.strip()]
        implicit=script.get('questionType') not in (None,'checkout') and any(
            isinstance(line,dict) and 'qns' in line and isinstance(after,dict) and 'ans' in after
            for line,after in zip(lines,lines[1:]))
        return len(spoken)>=3 or bool(spoken) and (
            bool(script.get('questions')) or implicit or any(isinstance(line,dict) and line.get('type')=='que' for line in lines))
    return isinstance(people,list) and any(
        isinstance(person,dict) and person.get('active') is True
        and isinstance(person.get('scripts'),list) and any(has_script(script) for script in person['scripts']) for person in people)

def game_scenarios():
    catalog={}
    paths=sorted(scenarios.glob('*.json'))
    original=scenarios/(original_name+'.json')
    legacy=library/'roster.json'
    if original not in paths and legacy.is_file():paths.insert(0,legacy)
    for path in paths:
        if path.is_symlink() or not path.is_file():continue
        try:content=read_roster(path)
        except (OSError,ValueError):continue
        if isinstance(content,dict):
            if not is_question_bank(content.get('questions')) and not has_playable_people(content.get('people')):continue
        elif not is_question_bank(content) and not has_playable_people(content):
            continue
        scenario=content.get('scenarioId') if isinstance(content,dict) else None
        if path in (original,legacy):scenario=''
        elif not isinstance(scenario,str) or not re.fullmatch(r'[0-9a-f]{32}',scenario) or scenario in catalog:
            scenario='file:'+path.name
        catalog[scenario]=(path,content)
    return catalog

def game_library(action,data):
    with db_lock:
        if action=='/save-question-bank':
            questions=data.get('questions')
            if not is_question_bank(questions):raise ScenarioNameError('請提供題庫 JSON 陣列。')
            name=data.get('name')
            name=name.strip() if isinstance(name,str) else ''
            if not valid_scenario_name(name):raise ScenarioNameError('請輸入有效的劇本名稱（1 到 60 字）。')
            scenarios.mkdir(exist_ok=True)
            if name_key(name)==name_key(original_name) or any(name_key(path.stem)==name_key(name) for path in scenarios.glob('*.json')):
                raise ScenarioNameError('已有同名劇本，請換一個名稱。')
            scenario=uuid.uuid4().hex
            metadata=data.get('bank')
            bank={field:metadata[field].strip() for field in ('kind','detail','year')
                  if isinstance(metadata,dict) and isinstance(metadata.get(field),str) and metadata[field].strip()}
            saved={'name':name,'scenarioId':scenario,'bank':bank,'questions':questions}
            atomic(scenarios/(name+'.json'),json.dumps(saved,ensure_ascii=False,indent=2).encode('utf8'))
            return {'id':scenario,'name':name}
        catalog=game_scenarios()
        if action=='/game-scenarios':
            return [{'id':scenario,'name':path.stem if scenario else original_name}
                    for scenario,(path,_) in catalog.items()]
        entry=catalog.get(data.get('scenario'))
        if entry is None:raise ScenarioNameError('找不到選取的劇本。')
        path,content=entry
        if action=='/delete-game-scenario':
            archive=trash/'scenarios'/uuid.uuid4().hex
            archive.mkdir(parents=True)
            translation=scenarios/'CH'/path.name
            moved=[]
            try:
                if translation.is_file() and translation.resolve()==translation:
                    (archive/'CH').mkdir()
                    os.replace(translation,archive/'CH'/path.name)
                    moved.append((archive/'CH'/path.name,translation))
                os.replace(path,archive/path.name)
            except OSError as error:
                for source,destination in reversed(moved):os.replace(source,destination)
                raise ScenarioNameError('無法移動劇本，請確認檔案未被占用。') from error
            scenario_paths.pop(data.get('scenario'),None)
            return {'deleted':True}
        if action=='/update-game-scenario':
            if data.get('expected')!=content:raise ScenarioNameError('劇本已被修改，請重新載入。')
            saved=data.get('content')
            if not isinstance(saved,(dict,list)):raise ScenarioNameError('劇本格式有誤。')
            previous=content if isinstance(content,dict) else {}
            current=saved if isinstance(saved,dict) else {}
            if previous.get('scenarioId')!=current.get('scenarioId'):
                raise ScenarioNameError('劇本識別碼有誤。')
            bank=is_question_bank(previous.get('questions',content))
            if bank and not is_question_bank(current.get('questions',saved)):
                raise ScenarioNameError('請補齊題型、主題和問句。')
            if not bank and not has_playable_people(current.get('people',saved)):
                raise ScenarioNameError('劇本至少需要一位有可用對話的角色。')
            added=scenario_character_ids(saved)-scenario_character_ids(content)
            if added and not added.issubset(read_character_profiles()):
                raise ScenarioNameError('請先在角色頁儲存新角色。')
            atomic(path,json.dumps(saved,ensure_ascii=False,indent=2).encode('utf8'))
            return {'content':saved}
        translation=scenarios/'CH'/path.name
        chinese=None
        if not translation.parent.is_symlink() and translation.is_file() and not translation.is_symlink():
            try:chinese=read_roster(translation)
            except (OSError,ValueError):pass
        return {'content':content,'translation':chinese}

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
            destination=scenario_audio(scenario)
            destination.parent.mkdir(parents=True,exist_ok=True)
            with tempfile.TemporaryDirectory(dir=destination.parent) as tmp:
                staged=P(tmp)/'audio'
                shutil.copytree(source,staged)
                os.replace(staged,destination)
                try:atomic(database,encoded)
                except OSError:
                    os.replace(destination,staged)
                    raise
    else:atomic(database,encoded)
    scenario_paths[scenario]=database
    return {'id':scenario,'state':{**saved,'scenarios':scenario_list()}}

def valid_character(character):
    if not isinstance(character,dict):return False
    look=character.get('look')
    valid_look=isinstance(look,dict) or (
        isinstance(look,list) and len(look)==8 and all(type(value) is int for value in look))
    return (valid_look and isinstance(character.get('id'),str) and bool(character['id'])
            and isinstance(character.get('name'),str) and isinstance(character.get('active'),bool))

def scenario_character_ids(content):
    metadata=content if isinstance(content,dict) else {}
    rows=content if isinstance(content,list) else metadata.get('questions')
    bank=isinstance(rows,list) and any(isinstance(row,dict) and 'qtype' in row for row in rows)
    if metadata and not bank:rows=metadata.get('people',[])
    if not isinstance(rows,list):rows=[]
    ids={row.get('character') for row in rows if isinstance(row,dict) and isinstance(row.get('character'),str)}
    if not bank:
        ids.update(row['id'] for row in rows if isinstance(row,dict) and 'character' not in row and isinstance(row.get('id'),str))
    stories=metadata.get('stories')
    if isinstance(stories,dict):ids.update(stories)
    return ids

def read_character_profiles():
    current=read_roster(character_table) if character_table.exists() else {}
    if not isinstance(current,dict):raise ScenarioNameError('共用角色表格式有誤。')
    return current

def require_unused_profiles(removed):
    paths=[*scenarios.glob('*.json'),*scenarios.glob('*/roster.json'),library/'roster.json']
    for path in paths:
        if not path.is_file() or path.resolve()!=path:continue
        try:content=read_roster(path)
        except (OSError,ValueError):continue
        if removed & scenario_character_ids(content):
            raise ScenarioNameError(f'這位角色仍被「{path.stem}」使用。')

def character_profiles(action,data):
    if action=='/character-profiles':
        with db_lock:return read_character_profiles()
    if action=='/delete-character':
        with db_lock:
            current=read_character_profiles()
            character_id=data.get('id')
            if not isinstance(character_id,str) or character_id not in current:
                raise ScenarioNameError('找不到選取的角色。')
            require_unused_profiles({character_id})
            archive=trash/'characters'
            archive.mkdir(parents=True,exist_ok=True)
            profile=current.pop(character_id)
            atomic(archive/(uuid.uuid4().hex+'.json'),json.dumps({character_id:profile},ensure_ascii=False,indent=2).encode('utf8'))
            atomic(character_table,json.dumps(current,ensure_ascii=False,indent=2).encode('utf8'))
            return {'deleted':True}
    incoming=data.get('characters')
    if not isinstance(incoming,dict) or action=='/import-characters' and not incoming:
        raise ScenarioNameError('請選擇角色 JSON。')
    profiles={}
    for character_id,profile in incoming.items():
        if not isinstance(profile,dict) or not valid_character({**profile,'id':character_id,'active':True}):
            raise ScenarioNameError('角色 JSON 有無效的名稱、ID 或外觀。')
        if not isinstance(profile.get('voice'),list) or len(profile['voice'])!=5:
            raise ScenarioNameError('角色的 voice 必須有五個設定值。')
        options=profile.get('voiceOptions',{})
        prompt=options.get('prompt','') if isinstance(options,dict) else None
        if not isinstance(prompt,str) or len(prompt)>160:raise ScenarioNameError('角色語氣需在 160 字以內。')
        saved={field:profile[field] for field in ('name','look','voice')}
        if prompt.strip():saved['voiceOptions']={'prompt':prompt.strip()}
        profiles[character_id]=saved
    with db_lock:
        current=read_character_profiles()
        if action=='/save-characters':
            if data.get('expected')!=current:
                raise ScenarioNameError('角色表已被修改，請重新載入。')
            removed=current.keys()-profiles.keys()
            if removed:require_unused_profiles(removed)
            atomic(character_table,json.dumps(profiles,ensure_ascii=False,indent=2).encode('utf8'))
            return profiles
        added={character_id:profile for character_id,profile in profiles.items() if character_id not in current}
        if added:
            atomic(character_table,json.dumps({**current,**added},ensure_ascii=False,indent=2).encode('utf8'))
        return {'added':len(added),'skipped':len(incoming)-len(added)}

def roster(action,data):
    with db_lock:
        list_scenarios=action=='/library' and data.get('editor')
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
            if not isinstance(people,list) or any(not valid_character(c) for c in people):raise ValueError()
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
store_theme='themes/convenience-store'
public_files={'home.html','random.html','parttime1.html',
              f'{store_theme}/data/items.json',f'{store_theme}/sfx/door.wav',f'{store_theme}/sfx/walk.mp3',
              f'{store_theme}/sfx/fail.mp3',f'{store_theme}/sfx/fail2.mp3',
              f'{store_theme}/ost/store.wav'}
public_images=re.compile(rf'(?:assets/(?:body|night|background)|{store_theme}/item)/[A-Za-z0-9_-]+\.(?:png|jpe?g)')
for folder,suffix in (('js','.js'),('css','.css'),('published-scenarios','.json')):
    public_files.update(f'{folder}/{path.name}' for path in (web/folder).glob('*'+suffix) if path.is_file() and not path.is_symlink())
data_files={f'data/{name}.json':library/f'{name}.json' for name in ('dialogues','characters')}
data_files.update({f'examples/{name}':scenarios/name for name in ('example.json','CH/example.json')})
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
def ffmpeg_path():
    executable=shutil.which('ffmpeg')
    if executable:return executable
    homebrew=P('/opt/homebrew/bin/ffmpeg')
    if sys.platform=='darwin' and homebrew.is_file():return str(homebrew)
    raise ScenarioNameError('找不到 FFmpeg。請安裝 FFmpeg，並將它加入 PATH。')

def level_audio(source,dest):
    subprocess.run([ffmpeg_path(),'-nostdin','-loglevel','error','-y',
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
        if scenario not in scenario_paths:
            if not isinstance(scenario,str) or not re.fullmatch(r'[0-9a-f]{32}',scenario) or scenario not in game_scenarios():
                raise ValueError()
    folder=scenario_audio(scenario)/('player' if owner=='player' else key(owner))
    # Stable path per character and rendered sentence, regardless of seed or pitch.
    out=folder/(key(text)+'.wav')
    stamp=out.with_suffix('.json')
    native_male=sys.platform=='darwin' and data.get('gender')=='male' and not ref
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
    if data.get('cached') and data.get('probe'):return b'1' if hit else None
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
                subprocess.run([ffmpeg_path(),'-loglevel','error','-y','-i',str(raw),'-af',filters,str(temp_path)],check=True,timeout=30)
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
        if path=='/':
            self.send_response(302)
            self.send_header('Location','/home.html')
            self.send_header('Content-Length','0')
            self.end_headers()
            return
        if path=='/favicon.ico':
            self.send_response(204)
            self.end_headers()
            return
        relative=path[1:]
        alias=data_files.get(relative)
        if relative in public_files or public_images.fullmatch(relative):
            alias=web/relative
        audio_wav=re.fullmatch(r'/audio/(?:original|scenarios/([0-9a-f]{32}))/((?:player|[0-9a-f]{64})/[0-9a-f]{64}\.wav)',path)
        if audio_wav:
            target=scenario_audio(audio_wav[1] or '')/audio_wav[2]
            if target.resolve()!=target or not target.is_file():
                self.send_error(404);return
            alias=target
        if alias is None or alias.resolve()!=alias or not alias.is_file():
            self.send_error(404);return
        previous,original_path=self.directory,self.path
        self.directory=str(alias.parent)
        self.path='/'+urllib.parse.quote(alias.name)
        try:return super().send_head()
        finally:self.directory,self.path=previous,original_path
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
            elif self.path in ('/game-scenarios','/game-scenario','/save-question-bank','/update-game-scenario','/delete-game-scenario'):
                result=json.dumps(game_library(self.path,data),ensure_ascii=False).encode()
                mime='application/json'
            elif self.path in ('/import-characters','/character-profiles','/save-characters','/delete-character'):
                result=json.dumps(character_profiles(self.path,data),ensure_ascii=False).encode()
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
                result=make(data);mime='application/octet-stream' if data.get('probe') else 'audio/wav'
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
        webbrowser.open(origin+'/home.html')
        with server:
            try:server.serve_forever()
            except KeyboardInterrupt:pass
