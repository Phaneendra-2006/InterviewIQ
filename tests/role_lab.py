"""Small reproducible, synthetic retrieval benchmark and retry lifecycle."""
from client import request, account
a,b=account(),account()
role='Software engineer'
cases=[
 ('JavaScript and React',['JavaScript','React']),
 ('Java with Spring Boot and MySQL',['Java','Spring Boot','SQL']),
 ('Build REST APIs using TypeScript',['API design','TypeScript']),
 ('Strong Python, pandas, machine learning and RAG',['Python','Machine learning','Retrieval']),
 ('Maintain Docker containers with K8s on AWS',['Docker','Kubernetes','AWS']),
 ('Power BI, Tableau, A/B testing',['Data visualization','Product analytics']),
 ('CI/CD with GitHub Actions and JUnit',['CI/CD','Testing']),
 ('Design distributed systems and microservices',['System design']),
 ('WCAG and accessibility',['Accessibility']),
 ('Node.js',['JavaScript']),
 ('Git workflows',['Git']),
 ('NoSQL and reactive programming',[]),
 ('JAVASCRIPT and JAVA',['Java','JavaScript']),
 ('Documentation and planning',[]),
 ('A/B testing and software testing',['Product analytics','Testing']),
 ('PostgreSQL postgres SQL',['SQL'])]
tp=fp=fn=exact=0
for text,expected in cases:
    fit=request('role-fit','POST',dict(role=role,description=text),a)
    actual={row['topic'] for row in fit['findings']}
    expected=set(expected)
    tp+=len(actual&expected)
    fp+=len(actual-expected)
    fn+=len(expected-actual)
    exact+=actual==expected
    if actual!=expected: print('DIFFERENCE',text,actual,expected)
print('Synthetic topic fixtures: %d/%d exact, micro precision %.3f, recall %.3f'%(exact,len(cases),tp/(tp+fp),tp/(tp+fn)))
assert exact==len(cases)
request('drills','POST',dict(role=role,topics=['unknown'],ai=False),a,422)
s=request('drills','POST',dict(role=role,topics=['SQL','Docker','SQL'],ai=False),a)
assert len(s['items'])==2
path='sessions/'+s['id']
request(path+'/retry','POST',{},a,409)
request(path+'/0','PUT',dict(answer='First I analyze the query plan.'),a)
request(path+'/finish','POST',{},a)
request(path+'/retry','POST',{},b,404)
retry=request(path+'/retry','POST',{},a)
assert retry['previousId']==s['id'] and retry['score'] is None
assert retry['items']==s['items']
request(path,'DELETE',token=a)
assert request('sessions/'+retry['id'],token=a)['previousId'] is None
print('PASS rubric validation, de-duplication, ownership, retry, preserved prompts and parent deletion')

