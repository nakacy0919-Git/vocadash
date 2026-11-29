#!/usr/bin/env python3
"""Append visually reviewed rows without replacing the existing indexed examples."""
import csv, importlib.util, json, re
from pathlib import Path

spec = importlib.util.spec_from_file_location('builder', Path(__file__).with_name('factbook-build.py'))
b = importlib.util.module_from_spec(spec)
spec.loader.exec_module(b)
index = b.read(b.DATA/'factbookExamples.json')
catalog = b.read(b.DATA/'factbookVideoIndex.json')
examples = index['examples']
seen = {(e['chapter'], e['number'], b.key(e['en'])) for e in examples}
lex, forms = b.lexicon()
topics_text = (b.ROOT/'src/lib/grammarCommand.js').read_text(encoding='utf8')
topics = json.JSONDecoder().raw_decode(topics_text[topics_text.index('[',topics_text.index('GRAMMAR_TOPICS')):])[0]
with (b.ROOT/'tools/factbook-visual-review.tsv').open(encoding='utf8') as f:
    for row in csv.DictReader(f, delimiter='\t'):
        assert None not in row and all(v is not None for v in row.values()), row
        chapter, page = int(row['chapter']), int(row['page'])
        number = int(row['number']) if row['number'] else None
        key = (chapter, number, b.key(row['en']))
        if key in seen:
            continue
        matches = [v for v in catalog['videos'] if v['chapter']==chapter and v['number']==number and v['kind']=='numbered' and '題名に詳細なし' not in v['title'] and v.get('id')]
        if not matches:
            continue
        roles = {r:b.split(row[field],';') for r,field in zip('SVOCM',['subject','verb','object','complement','modifier'])}
        e = dict(id=f'fb-visual-{page}-{len(examples)}', chapter=chapter, number=number, en=row['en'], ja=row['ja'] or None, pages=[page], structure=row['structure'], tags=b.split(row['tags']), phrases=b.split(row['phrases']), roles=roles, source='Factbook PDF.pdf', textVerification='visual', videoMatch='visually reviewed PDF slide and title/sequence correspondence; playback not verified', exampleType='example_type_unconfirmed', numberStatus='topic_candidate', videoMatchStatus='topic_candidate', videoIds=[v['id'] for v in matches], videoUrls=[v['url'] for v in matches], translationStatus='source' if row['ja'] else 'unavailable')
        e['tokens'] = b.annotate(e,lex,forms)
        e['keywordsJa'] = list(dict.fromkeys(e['tags']+[catalog['chapters'][chapter-1]['category']]+[{'S':'主語','V':'動詞','O':'目的語','C':'補語','M':'修飾語'}[r] for r,v in roles.items() if v]))
        aliases = [a for name,_,aa,_ in topics if any(name in tag for tag in e['tags']) for a in aa if re.fullmatch(r'[a-zA-Z0-9 /+.-]+',a)]
        e['keywordsEn'] = list(dict.fromkeys(e['phrases']+aliases+[t['surface'] for t in e['tokens']]+[l for t in e['tokens'] for l in t.get('lemmas',[])]+[{'S':'subject','V':'verb','O':'object','C':'complement','M':'modifier'}[r] for r,v in roles.items() if v]))
        examples.append(e)
        seen.add(key)
examples.sort(key=lambda e:(min(e['pages']),e['id']))
stats=index['stats']
stats.update(examples=len(examples), linkedExamples=sum(bool(e['videoIds']) for e in examples), unmatchedExamples=sum(not e['videoIds'] for e in examples), uniqueLinkedVideos=len({i for e in examples for i in e['videoIds']}), pagesWithReviewedExamples=len({p for e in examples for p in e['pages']}), tokenOccurrences=sum(len(e['tokens']) for e in examples), uniqueWordForms=len({b.norm(t['surface']) for e in examples for t in e['tokens']}))
b.dump(b.DATA/'factbookExamples.json',index)
b.dump(b.DATA/'factbookCoverage.json',stats)
print(json.dumps(stats,ensure_ascii=False))
