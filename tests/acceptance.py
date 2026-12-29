from client import request, account, time, statistics, ThreadPoolExecutor
request('home',code=401)
a,b=account(),account()
print('PASS registration, login and anonymous rejection')
def upload(content,code):
    body=b'--iq\r\nContent-Disposition: form-data; name="file"; filename="cv.pdf"\r\nContent-Type: application/pdf\r\n\r\n'+content+b'\r\n--iq--\r\n'
    return request('resume','POST',body,a,code,'multipart/form-data; boundary=iq')
upload(b'not pdf',415)
def pdf():
    stream=b'BT /F1 14 Tf 40 700 Td (Java SQL React) Tj ET'
    objs=[b'<</Type/Catalog/Pages 2 0 R>>',b'<</Type/Pages/Kids[3 0 R]/Count 1>>',b'<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>',b'<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',b'<</Length %d>>\nstream\n'%len(stream)+stream+b'\nendstream']
    out=b'%PDF-1.4\n'; offsets=[]
    for i,o in enumerate(objs,1):
        offsets.append(len(out))
        out+=b'%d 0 obj\n'%i+o+b'\nendobj\n'
    x=len(out)
    return out+b'xref\n0 6\n0000000000 65535 f \n'+b''.join(b'%010d 00000 n \n'%v for v in offsets)+b'trailer\n<</Root 1 0 R/Size 6>>\nstartxref\n%d\n%%%%EOF'%x
fields=upload(pdf(),200)['fields']
assert 'Java' in fields['skills']
fields['skills']='SQL'
request('resume','PUT',fields,a)
assert not request('resume',token=b)
fit=request('role-fit','POST',dict(role='Developer',description='SQL and Docker'),a)
assert {v['topic']:v['covered'] for v in fit['findings']}=={'SQL':True,'Docker':False}
print('PASS saved-field coverage')
print('PASS PDF validation, extraction, correction and isolation')
config=dict(role='Analyst',count=3,category='Mixed',level='Student',difficulty='Medium',description='SQL',resume=True,ai=False)
s=request('sessions','POST',config,a)
path='sessions/'+s['id']
assert s['items'][0]['prompt']['skill']=='SQL'
request(path,token=b,code=404)
assert not request('avatar',token=a)['available']
request('avatar','POST',{},b,403)
request(path+'/0/follow-up','POST',dict(answer='test'),b,404)
probe=request(path+'/0/follow-up','POST',dict(answer='Time went down 42 percent'),a)
assert '42' in probe['question'] and probe['source']=='Local'
print('PASS follow-up content, ownership and disabled video access')
request(path,'DELETE',token=b,code=404)
request(path+'/0','PUT',dict(answer='First I read the plan then I measure latency after adding an index.'),a)
s=request(path+'/finish','POST',{},a)
assert s['score']>0 and not s['items'][1]['review'] and s['items'][0]['review']['technical'] is None
request(path+'/0','PUT',dict(answer='overwrite'),a,409)
request(path+'/rating?helpful=true','PUT',{},a)
print('PASS retrieval, ownership, scoring, abstention, locking and rating')
def sample(i):
    start=time.perf_counter()
    assert request('home',token=a)['sessions'][0]['score']==s['score']
    return 1000*(time.perf_counter()-start)
with ThreadPoolExecutor(5) as pool: times=sorted(pool.map(sample,range(40)))
print('GET home 40 requests / 5 workers, median %.1f ms, p95 %.1f ms'%(statistics.median(times),times[37]))
request(path,'DELETE',token=a)
assert not request('home',token=a)['sessions']
request('resume','DELETE',token=a)
request('logout','POST',{},a)
request('home',token=a,code=401)
print('PASS deletion and JWT revocation')


