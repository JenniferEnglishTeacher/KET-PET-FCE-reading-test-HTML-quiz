import spacy, glob, re, json, html
nlp=spacy.load('en_core_web_sm')
POS={'NOUN':'n.','VERB':'v.','ADJ':'adj.','ADV':'adv.'}
lex={}
for l in open('pipeline/fce-reading/lex.tsv'):
    k,p,d,z=l.rstrip('\n').split('\t')
    if any(x[0]==p for x in lex.get(k,[])): continue
    lex.setdefault(k,[]).append([p,d,z])
cands=json.load(open('pipeline/fce-reading/cands2.json'))
formmap={}
for o in cands:
    if o[0] in lex:
        for f in o[3]: formmap.setdefault(f,o[0])
extra={'undaunted':'undaunted','unco-operative':'unco-operative','cramped':'cramped','seagoing':'seagoing','misbehaving':'misbehave','exasperated':'exasperated','overwhelmed':'overwhelmed','tormented':'tormented','relieved':'relieved','resigned':'resigned','stooped':'stooped','strewn':'strewn','steeped':'steeped','speckled':'speckled','mystified':'mystified','soaked':'soak','frustrated':'frustrated','installed':'install','installing':'install','undercutting':'undercut','gymnastics':'gymnastics','vocals':'vocal','taxing':'taxing','themed':'themed','terraced':'terraced','spirited':'spirited','understated':'understated','underlying':'underlying','assured':'assured','confined':'confine','polished':'polished','animated':'animated','engaging':'engage','hushed':'hush','synthesisers':'synthesiser','synthesizers':'synthesizer','stereotypes':'stereotype','stereotyped':'stereotype'}
formmap.update(extra)
phr=[]; phrlex={}
for l in open('pipeline/fce-reading/phrases.tsv'):
    k,vs,p,d,z=l.rstrip('\n').split('\t'); phrlex[k]=[p,d,z]
    for v in vs.split('|'): phr.append((v,k))
phr.sort(key=lambda x:-len(x[0]))
def norm(s): return s.replace('’',"'").lower()
used=set(); usedp=set()
def annotate(s):
    # returns html for a content string
    ns=norm(s); spans=[]
    for v,k in phr:
        nv=norm(v); st=0
        while True:
            i=ns.find(nv,st)
            if i<0: break
            j=i+len(nv); st=j
            if (i>0 and ns[i-1].isalpha()) or (j<len(ns) and ns[j].isalpha()): continue
            if any(not(j<=a or i>=b) for a,b,_ in spans): continue
            spans.append((i,j,k))
    out=[]; pos=0
    doc=nlp(s)
    toks=[t for t in doc]
    marks=[]
    for a,b,k in spans: marks.append((a,b,'p',k,None))
    for t in toks:
        a,b=t.idx,t.idx+len(t.text)
        if any(not(b<=x or a>=y) for x,y,*_ in [(m[0],m[1]) for m in marks if m[2]=='p']): continue
        w=t.text
        if not re.match(r"^[A-Za-z][A-Za-z\-]*$",w): continue
        if w[0].isupper() and not t.is_sent_start and t.pos_=='PROPN': continue
        if t.pos_=='PROPN' and w.lower() not in formmap: continue
        lw=w.lower(); key=None
        if lw in lex and t.pos_=='VERB' and t.lemma_.lower() in lex and t.lemma_.lower()!=lw and t.lemma_.lower() not in ('animate',): key=t.lemma_.lower()
        elif lw in lex: key=lw
        elif lw in formmap: key=formmap[lw]
        elif t.lemma_.lower() in lex: key=t.lemma_.lower()
        if not key: continue
        senses=lex[key]; idx=0
        want=POS.get(t.pos_)
        for n,sn in enumerate(senses):
            if sn[0]==want: idx=n;break
        marks.append((a,b,'w',key,idx))
    marks.sort()
    for a,b,typ,k,idx in marks:
        out.append(html.escape(s[pos:a]))
        if typ=='p':
            usedp.add(k); out.append(f'<button type="button" class="lk lk-p" data-p="{html.escape(k)}">{html.escape(s[a:b])}</button>')
        else:
            used.add(k); out.append(f'<button type="button" class="lk" data-k="{html.escape(k)}" data-i="{idx}">{html.escape(s[a:b])}</button>')
        pos=b
    out.append(html.escape(s[pos:]))
    r=''.join(out)
    r=re.sub(r'\[\[(\d+)\]\]',r'<span class="gap-box">\1</span>',r)
    r=re.sub(r'\[(lines? [\d–]+)\]',r'<span class="line-ref">\1</span>',r)
    return r
pages={}
for f in sorted(glob.glob('pipeline/fce-reading/pages/*.txt')):
    name=f.split('/')[-1][:-4]; blocks=open(f).read().strip().split('\n\n'); H=[]
    for b in blocks:
        lines=b.split('\n')
        if len(lines)==1 or re.match(r'^### [A-H]  ',lines[0]) or not any(re.match(r'^(\d+( \d+)?|[A-H]) ',x) for x in lines[1:]):
            # heading or paragraph(s)
            for x in lines:
                if x.startswith('### '): H.append(f'<h4 class="tx-sub">{annotate(x[4:])}</h4>')
                elif x.startswith('## '): H.append(f'<h3 class="tx-part">{html.escape(x[3:])}</h3>')
                elif x.startswith('# '): H.append(f'<h2 class="tx-title">{annotate(x[2:])}</h2>')
                elif x.startswith('> '): H.append(f'<p class="tx-lead">{annotate(x[2:])}</p>')
                else: H.append(f'<p>{annotate(x)}</p>')
            continue
        H.append('<div class="tx-list">')
        for x in lines:
            if x.startswith('### '): H.append(f'<h4 class="tx-sub">{annotate(x[4:])}</h4>'); continue
            if re.match(r'^\d+$',x): H.append(f'<p class="tx-q"><b class="tx-num">{x}</b></p>'); continue
            m=re.match(r'^(\d+(?: \d+)?) (.*)$',x)
            if m: H.append(f'<p class="tx-q"><b class="tx-num">{m.group(1).replace(" "," · ")}</b> {annotate(m.group(2))}</p>'); continue
            m=re.match(r'^([A-H]) (.*)$',x)
            if m: H.append(f'<p class="tx-opt"><b>{m.group(1)}</b> {annotate(m.group(2))}</p>'); continue
            H.append(f'<p>{annotate(x)}</p>')
        H.append('</div>')
    pages[name]='\n'.join(H)
L={k:v for k,v in lex.items() if k in used}
P={k:v for k,v in phrlex.items() if k in usedp}
js='window.FCE_PAGE_HTML = '+json.dumps(pages,ensure_ascii=False)+';\nwindow.FCE_LEXICON = '+json.dumps(L,ensure_ascii=False)+';\nwindow.FCE_PHRASES = '+json.dumps(P,ensure_ascii=False)+';\n'
open('data-fce-text.js','w').write(js)
print(len(pages),len(L),len(P),len(js))
print('unused lex:',len(set(lex)-used),'unused phr:',set(phrlex)-usedp)
