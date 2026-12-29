"""Use only against a disposable InterviewIQ test database."""
import urllib.request as http, urllib.error, json, uuid, time, statistics, sys
from concurrent.futures import ThreadPoolExecutor
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8080'
def request(path,method='GET',data=None,token='',code=200,kind='application/json'):
    body=data if isinstance(data,bytes) else json.dumps(data).encode() if data is not None else None
    req=http.Request(base+'/api/'+path,body,{'Authorization':'Bearer '+token,'Content-Type':kind},method=method)
    try:
        res=http.urlopen(req,timeout=15)
    except urllib.error.HTTPError as exc:
        res=exc
    value=res.read()
    assert res.code==code,(path,res.code,code,value[:120])
    return json.loads(value) if value else None
def account():
    data=dict(email=str(uuid.uuid4())+'@example.org',password='a1'+uuid.uuid4().hex,name='Atlas')
    request('register','POST',data,code=201)
    return request('login','POST',data)['token']

