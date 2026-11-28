#!/usr/bin/env python3
"""Build reviewable FACTBOOK indexes without promoting uncertain OCR to examples."""
import argparse, collections, csv, json, re, unicodedata
from pathlib import Path
import fitz

ROOT=Path(__file__).resolve().parents[1]
DATA=ROOT/'src/data'
def read(p): return json.loads(p.read_text(encoding='utf8'))
def dump(p,x): p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
def norm(s): return re.sub(r'\s+',' ',unicodedata.normalize('NFKC',s or '').replace('’',"'")).strip().lower()
def key(s): return norm(s).rstrip('.!?')
def words(s): return re.findall(r"[A-Za-z]+(?:[-'][A-Za-z]+)*|\d+(?:\.\d+)?%?",s)
def split(s,sep=','): return [x.strip() for x in (s or '').split(sep) if x.strip()]
def csvout(p,rows):
    with p.open('w',encoding='utf-8-sig',newline='') as f: csv.writer(f).writerows(rows)

POS={'noun':'名詞','verb':'動詞','adjective':'形容詞','adverb':'副詞','pronoun':'代名詞','preposition':'前置詞','conjunction':'接続詞','determiner':'限定詞','article':'冠詞','numeral':'数詞','interjection':'間投詞','auxiliary verb':'助動詞'}
FUNC={}
for label,items in {'代名詞':'i me you he him she her it we us they them myself yourself everything someone who whom whose what which', '限定詞':'my your his her its our their this that these those each every all many few any some', '冠詞':'a an the','助動詞':'will would can could must may might shall should cannot','接続詞':'and or but because if when once although while','前置詞':'of by in on at from into during with for over above under around than','副詞':'not never always very too again yesterday tomorrow tonight here there more most already soon later please only just right away', '数詞':'one two three seven eight ten', '間投詞':'ok yes no sorry'}.items():
    for w in items.split(): FUNC.setdefault(w,set()).add(label)
IRREG={'am':'be','is':'be','are':'be','was':'be','were':'be','been':'be','being':'be','has':'have','had':'have','does':'do','did':'do','done':'do','made':'make','gave':'give','given':'give','saw':'see','seen':'see','told':'tell','said':'say','taught':'teach','got':'get','gotten':'get','found':'find','went':'go','flew':'fly','ran':'run','ate':'eat','came':'come','knew':'know','kept':'keep','felt':'feel','bought':'buy','born':'bear','lied':'lie','people':'person','children':'child','men':'man','better':'good','best':'good','bigger':'big','higher':'high','harder':'hard','larger':'large','largest':'large','cheaper':'cheap','less':'little'}
def lexicon():
    lex=collections.defaultdict(set); forms=collections.defaultdict(set)
    for f in (ROOT/'data/vocabulary-drafts/batches').glob('*.json'):
        for r in read(f).get('records',[]):
            pos=r.get('partOfSpeech',''); head=norm(r.get('headword'))
            if pos in POS: lex[head].add(POS[pos])
    m=(DATA/'universe-verb-morphology-review.js').read_text(encoding='utf8'); m=json.JSONDecoder().raw_decode(m[m.index('{'):])[0]
    for lemma,val in m.items():
        lex[lemma].add('動詞')
        for link in val.get('links',[]):
            if link.get('lemma')==lemma and link.get('morphology'):
                forms[norm(link['word'])].add(lemma)
    return lex,forms

def annotate(e,lex,forms):
    toks=[]; ranges=collections.defaultdict(set)
    src=norm(e['en']); spans=[]
    for role,parts in e.get('roles',{}).items():
        for part in parts:
            for m in re.finditer(r'(?<![\w\-])'+re.escape(norm(part))+r'(?![\w\-])',src): spans.append((m.start(),m.end(),role))
    for m in re.finditer(r"[A-Za-z]+(?:[-'][A-Za-z]+)*|\d+(?:\.\d+)?%?",e['en']):
        surface=m.group(); w=norm(surface); roles=sorted({r for a,b,r in spans if a<=m.start() and m.end()<=b},key='SVOCM'.index)
        pos=set(FUNC.get(w,set())); lemmas=set(); derived=False
        if w in IRREG: lemmas.add(IRREG[w]); derived=True
        if w in forms: lemmas.update(forms[w]); derived=True
        if w in lex and not pos: pos.update(lex[w]); lemmas.add(w)
        # Explicit contracted forms retain original surface and list possible expansions.
        contraction=re.fullmatch(r"(i|you|he|she|it|we|they|there)'(m|s|re|ve|ll|d)",w)
        if contraction:
            base,ending=contraction.groups(); expansion={'m':['be'],'s':['be','have'],'re':['be'],'ve':['have'],'ll':['will'],'d':['would','have']}[ending]
            if ending=='s' and re.search(r"\b(?:stopped|been|finished|cleaned|tried)\b",src[m.end():]): expansion=['have']
            elif ending=='s': expansion=['be']
            lemmas={base,*expansion}; pos={'代名詞' if base!='there' else '副詞','助動詞／be動詞'}; roles=sorted(set(roles)|{'V'},key='SVOCM'.index)
        elif w in {"don't","doesn't","didn't","can't","couldn't","mustn't","isn't","aren't","wasn't","weren't","won't","let's"}:
            lemmas={ {"don't":"do","doesn't":"do","didn't":"do","can't":"can","couldn't":"could","mustn't":"must","isn't":"be","aren't":"be","wasn't":"be","weren't":"be","won't":"will","let's":"let"}[w]}; pos={'助動詞' if w!="let's" else '動詞'}
            if w!="let's": lemmas.add('not')
        elif w.endswith("'s"):
            lemmas={w[:-2]}; pos={'名詞／所有格'}
        else:
            if not pos:
                stems=[]
                if w.endswith('ies'): stems.append(w[:-3]+'y')
                if w.endswith('s'): stems.extend([w[:-1],w[:-2]])
                if w.endswith('ed'): stems.extend([w[:-2],w[:-1],w[:-3]+'y',w[:-3]])
                if w.endswith('ing'): stems.extend([w[:-3],w[:-3]+'e',w[:-4]])
                for stem in stems:
                    if stem in lex: lemmas.add(stem); pos.update(lex[stem]); derived=True
            for lemma in lemmas:
                if w not in FUNC: pos.update(lex.get(lemma,[]))
            if w in {'am','is','are','was','were','been','being'}: pos={'動詞'}; lemmas={'be'}
            if w=='to':
                after=words(e['en'][m.end():]); nextword=norm(after[0]) if after else ''
                pos={'不定詞マーカー'} if '動詞' in lex.get(nextword,set()) else {'前置詞','不定詞マーカー'}
                lemmas={'to'}
            if w in {'who','whom','whose','which','that'} and any('関係' in tag for tag in e['tags']):
                pos={'関係代名詞'}; lemmas={w}
            if w.isdigit() or w.endswith('%'): pos={'数詞'}
            if not pos and surface[0].isupper() and m.start()>0: pos={'固有名詞候補'}
            if 'V' in roles and '動詞' in pos and w not in FUNC: pos={'動詞'}
            if len(pos)>1 and 'V' in roles and '助動詞' in pos: pos={'助動詞'}
            if 'C' in roles and '形容詞' in pos and w not in FUNC: pos={'形容詞'}
            if not lemmas and pos: lemmas={w}
        toks.append({'surface':surface,'lemma':(next(iter(lemmas)) if len(lemmas)==1 else None),'lemmas':sorted(lemmas),'pos':next(iter(pos)) if len(pos)==1 else '要確認','posCandidates':sorted(pos),'role':'/'.join(roles) or '要確認','roles':roles,'analysisStatus':'辞書・形態候補' if pos else '要確認'})
    return toks

def main():
    ap=argparse.ArgumentParser(); ap.add_argument('pdf'); ap.add_argument('ocr'); ap.add_argument('out'); args=ap.parse_args(); out=Path(args.out);out.mkdir(parents=True,exist_ok=True)
    videos=read(DATA/'factbookVideoIndex.json'); vv=videos['videos']; chapters=videos['chapters']; lex,forms=lexicon()
    old=read(DATA/'factbookExamples.json'); base=[e for e in old['examples'] if not e['id'].startswith('fb-visual-')]
    examples={}
    for e in base:
        e.setdefault('roles',{r:[t['surface'] for t in e['tokens'] if t['role']==r] for r in 'SVOCM'})
        e['phrases']=next((x.get('phrases',[]) for x in read(DATA/'factbookLexicalIndex.partial.json')['examples'] if x.get('id')==e['id']),[])
        examples[(e['chapter'],e['number'],key(e['en']))]=e
    with (ROOT/'tools/factbook-visual-review.tsv').open(encoding='utf8') as f:
        for r in csv.DictReader(f,delimiter='\t'):
            n=int(r['number']) if r['number'] else None; chapter=int(r['chapter']); page=int(r['page']); k=(chapter,n,key(r['en']))
            if k in examples: examples[k]['pages']=sorted(set(examples[k]['pages']+[page]));continue
            e={'id':f'fb-visual-{page}-{len(examples)}','chapter':chapter,'number':n,'en':r['en'],'ja':r['ja'] or None,'pages':[page],'structure':r['structure'],'tags':split(r['tags']),'phrases':split(r['phrases']),'roles':{role:split(r[field],';') for role,field in zip('SVOCM',['subject','verb','object','complement','modifier'])},'source':'Factbook PDF.pdf','textVerification':'visual','videoMatch':'title/topic candidate; playback and printed example number not verified','exampleType':'counterexample' if '誤用例' in r['tags'] else 'transformation' if '変形前' in r['tags'] or page==1042 else 'example_type_unconfirmed'}
            e['tokens']=annotate(e,lex,forms);examples[k]=e
    examples=sorted(examples.values(),key=lambda e:(min(e['pages']),e['id']))
    topics_text=(ROOT/'src/lib/grammarCommand.js').read_text(encoding='utf8'); topics=json.JSONDecoder().raw_decode(topics_text[topics_text.index('[',topics_text.index('GRAMMAR_TOPICS')):])[0]
    translations={
        'When we heard the news, we became excited.':'そのニュースを聞いたとき、私たちはワクワクした。',
        'Are you happy?':'あなたは幸せですか。','He is not happy.':'彼は幸せではありません。','He is happy.':'彼は幸せです。',
        'You like dogs.':'あなたは犬が好きです。','I do not like dogs.':'私は犬が好きではありません。','I do like dogs.':'私は本当に犬が好きです。',
        'I am a student.':'私は生徒です。','You are very kind.':'あなたはとても親切です。','Ken is so smart!':'ケンはとても頭がいい！',
        'Ken and Mary are in the schoolyard.':'ケンとメアリーは校庭にいます。','I play soccer at school.':'私は学校でサッカーをします。','My son jogs every morning.':'息子は毎朝ジョギングします。',
        "I'm having a pen.":'私はペンを持っています。（進行形の誤用例）',"I'll lend you the money.":'君にそのお金を貸してあげるよ。'
    }
    for e in examples:
        if e.get('translationStatus')!='authored_translation':
            e['translationStatus']='source' if e.get('ja') else 'unavailable'
        if not e.get('ja') and e['en'] in translations:
            e['ja']=translations[e['en']];e['translationStatus']='authored_translation'
        matches=[v for v in vv if e['number'] is not None and v['number']==e['number'] and v['chapter']==e['chapter'] and v['kind']=='numbered' and '題名に詳細なし' not in v['title'] and v.get('id')]
        e['videoIds']=[v['id'] for v in matches];e['videoUrls']=[v['url'] for v in matches];e['numberStatus']='topic_candidate' if e['number'] else 'unconfirmed';e['videoMatchStatus']='topic_candidate' if matches else 'unmatched'
        e['keywordsJa']=list(dict.fromkeys(e['tags']+[chapters[e['chapter']-1]['category']]+[{'S':'主語','V':'動詞','O':'目的語','C':'補語','M':'修飾語'}[r] for r,v in e['roles'].items() if r in 'SVOCM' and v]))
        topic_aliases=[a for name,_,aliases,_ in topics if any(name in tag for tag in e['tags']) for a in aliases if re.fullmatch(r'[a-zA-Z0-9 /+.-]+',a)]
        e['keywordsEn']=list(dict.fromkeys(e['phrases']+topic_aliases+[t['surface'] for t in e['tokens']]+[l for t in e['tokens'] for l in (t.get('lemmas') or [t.get('lemma')]) if l]+[{'S':'subject','V':'verb','O':'object','C':'complement','M':'modifier'}[r] for r,v in e['roles'].items() if r in 'SVOCM' and v]))
    bypage=collections.defaultdict(list)
    for e in examples:
        for p in e['pages']: bypage[p].append(e['id'])
    pages=[]; chapter=1; doc=fitz.open(args.pdf)
    for i,p in enumerate(doc):
        n=i+1; raw=p.get_text(); m=re.search(r'Chapter\s*(\d+)',raw); m2=re.search(r'Chapter\s*[^\n]+\n(\d+)\b',raw)
        c=int(m.group(1)) if m else int(m2.group(1)) if m2 else None
        if c and 1<=c<=18: chapter=c
        # On pages with no numeric header, hold the prior chapter, never infer an example number.
        r=read(Path(args.ocr)/f'{n:04}.json'); r['chapter']=chapter;r['visualExampleIds']=bypage[n];r['reviewStatus']='partially_reviewed' if bypage[n] else 'review_required';r['note']='One or more example strings reviewed, not necessarily all text on the page' if bypage[n] else 'No complete visual verification; raw candidates only'
        pages.append(r)
    stats={'sourcePages':len(doc),'renderedPages':sum(p['rendered'] for p in pages),'ocrCompletedPages':sum(p['ocr_status']=='completed' for p in pages),'ocrNoTextPages':sum(p['ocr_status']=='no_text_detected' for p in pages),'ocrErrorPages':sum(p['ocr_status']=='error' for p in pages),'pagesWithReviewedExamples':sum(bool(p['visualExampleIds']) for p in pages),'pagesNeedingFullReview':len(pages),'examples':len(examples),'linkedExamples':sum(bool(e['videoIds']) for e in examples),'unmatchedExamples':sum(not e['videoIds'] for e in examples),'videos':len(vv),'uniqueLinkedVideos':len({i for e in examples for i in e['videoIds']}),'tokenOccurrences':sum(len(e['tokens']) for e in examples),'uniqueWordForms':len({norm(t['surface']) for e in examples for t in e['tokens']}),'fullReviewComplete':False,'referenceBookStatus':'separate reference-book file not located; no invented join'}
    index={'source':'Factbook PDF.pdf','sourcePages':len(doc),'coverage':'All pages rendered and OCR processed; visually reviewed subset only. OCR candidates remain separate. Video matches and example numbers are provisional, based on existing index titles.','stats':stats,'examples':examples}
    dump(DATA/'factbookExamples.json',index);dump(out/'FACTBOOK_Analysis.json',{'metadata':stats,'examples':examples,'videos':vv,'chapters':chapters,'pages':pages})
    dump(out/'FACTBOOK_Page_Audit.json',{'metadata':stats,'pages':pages})
    erows=[['ID','Chapter','例文番号候補','PDFページ','英文','日本語訳','構文','主語','動詞','目的語','補語','修飾語','文法','フレーズ','日本語検索','英語検索','動画ID候補','YouTube URL候補','動画対応','例文種別','訳の出典']]+[[e['id'],e['chapter'],e['number'],','.join(map(str,e['pages'])),e['en'],e['ja'],e['structure'],*['; '.join(e['roles'].get(r,[])) for r in 'SVOCM'],', '.join(e['tags']),', '.join(e['phrases']),', '.join(e['keywordsJa']),', '.join(e['keywordsEn']),', '.join(e['videoIds']),', '.join(e['videoUrls']),e['videoMatchStatus'],e.get('exampleType','example_type_unconfirmed'),e['translationStatus']] for e in examples]
    trows=[['例文ID','Chapter','PDFページ','語形','原形','原形候補','品詞','品詞候補','文要素','解析状態']]+[[e['id'],e['chapter'],','.join(map(str,e['pages'])),t['surface'],t.get('lemma'),', '.join(t.get('lemmas',[])),t['pos'],', '.join(t.get('posCandidates',[])),t['role'],t.get('analysisStatus','既存解析')] for e in examples for t in e['tokens']]
    prows=[['PDFページ','Chapter','画像レンダリング','OCR状態','OCR行数','OCR候補（未確認）','PDFテキスト層','確認済み例文ID','確認状態']]+[[p['page'],p['chapter'],p['rendered'],p['ocr_status'],len(p.get('ocr_lines',[])), '\n'.join(l['text'] for l in p.get('ocr_lines',[])),p.get('text_layer',''),', '.join(p['visualExampleIds']),p['reviewStatus']] for p in pages]
    vrows=[['Chapter','例文番号','動画種別','タイトル','動画ID','URL','既存確認状態']]+[[v['chapter'],v['number'],v['kind'],v['title'],v['id'],v['url'],v.get('status','')] for v in vv]
    for name,rows in [('Examples',erows),('Vocabulary',trows),('Page_Audit',prows),('Videos',vrows)]:csvout(out/f'FACTBOOK_{name}.csv',rows)
    dump(out/'workbook_tables.json',{'Summary':[['項目','件数・状態']]+[[k,v] for k,v in stats.items()], 'Examples':erows,'Vocabulary':trows,'Page Audit':prows,'Videos':vrows})
    dump(DATA/'factbookCoverage.json',stats)
    print(json.dumps(stats,ensure_ascii=False))

if __name__=='__main__':main()
