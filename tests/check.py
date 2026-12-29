import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
for link in re.findall(r'\]\(([^)]+)\)',(root/'README.md').read_text(encoding='utf8')):
    if not link.startswith(('http','#')):
        assert (root/link).is_file(),link
cases=json.loads((root/'evaluation/cases.json').read_text(encoding='utf8'))
assert len({c['id'] for c in cases})==len(cases)
assert {c['category'] for c in cases}=={'HR','Technical','Behavioral','Mixed'}
assert any(not c['answer'] and c['expected']=='abstain' for c in cases)
spec=json.loads((root/'docs/openapi.json').read_text(encoding='utf8'))
assert '/api/sessions' in spec['paths']
for line in (root/'.env.example').read_text().splitlines():
    if line.startswith(('JWT_SECRET','POSTGRES_PASSWORD','AI_API_KEY','AVATAR_KEY')):
        assert line.endswith('=')
print('PASS docs, images, fixtures, OpenAPI and blank secrets')

