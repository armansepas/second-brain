# Wires finished curriculum work into the vault: entry-note Practice tables, index.md lines, graph colors, Job Board slices.
# Usage: python3 .agents/tools/curriculum/wire.py <done.json> ["Topic A|Topic B"]
# done.json = {"lessons": {"<Topic>": {"notes": [...], "indexLine": "..."}}, "practice": [{"file": "<Topic> Scenario - X.md", "trains": "..."}]}
# Only touches topics whose files are already committed. Commit entry notes by explicit path afterwards, never with a glob.
# usage: python3 wire.py done.json  -> updates entry-note Practice tables, index lines, graph colors, Job Board slices
import json,os,re,sys,subprocess
d=json.load(open(sys.argv[1]))
only=set(sys.argv[2].split('|')) if len(sys.argv)>2 else None
def committed(path):
    return subprocess.run(['git','ls-files','--error-unmatch',path],capture_output=True).returncode==0
# practice per topic
prac={}
for p in d['practice']:
    f=p['file']; t=f.split(' Scenario - ')[0] if ' Scenario - ' in f else f.split(' Capstone - ')[0]
    if committed(f'notes/{t}/{f}'): prac.setdefault(t,[]).append(p)
for t,items in prac.items():
    if only and t not in only: continue
    p=f'notes/{t}/_{t}.md'; s=open(p).read()
    rows=["| Kind | Note | Trains |","|---|---|---|"]
    for it in sorted(items,key=lambda x:0 if 'Scenario' in x['file'] else 1):
        kind='Scenario' if ' Scenario - ' in it['file'] else 'Capstone'
        rows.append(f"| {kind} | [[{it['file'][:-3]}]] | {it['trains'].replace('|','/')} |")
    block="## Practice\n\n"+"\n".join(rows)+"\n\n"
    s2=re.sub(r"## Practice\n.*?(?=\n## )", block.rstrip('\n')+"\n", s, count=1, flags=re.S)
    open(p,'w').write(s2); print('practice wired:',t,len(items))
# index lines
idx=open('index.md').read()
for t,v in d['lessons'].items():
    if only and t not in only: continue
    if not committed(f'notes/{t}/_{t}.md') or f'[[_{t}|' in idx: continue
    line=v['indexLine'].strip()
    if not line.startswith('- '): line='- '+line
    # keep it short: cut parenthetical source details
    line=re.sub(r"\s*\((MDN|.*?commit|.*?checked).*\)$","",line)
    sec='## Dev'
    i=idx.index(sec); j=idx.index('\n## ',i+1)
    idx=idx[:j].rstrip('\n')+'\n'+line+'\n'+idx[j:]
    print('index:',t)
open('index.md','w').write(idx)
# graph colors
g=json.load(open('.obsidian/graph.json'))
palette=['10B981','EF4444','F97316','A855F7','06B6D4','84CC16','EAB308','14B8A6','F43F5E','6366F1','0EA5E9','D946EF','22C55E','FB923C','64748B','8B5CF6','2DD4BF','FACC15','E11D48','4ADE80','38BDF8','C084FC','FDBA74','94A3B8','A3E635','F472B6','67E8F9','FCA5A5','86EFAC','93C5FD','FDE047']
have={c['query'] for c in g['colorGroups']}
used={c['color']['rgb'] for c in g['colorGroups']}
k=0
for t in d['lessons']:
    if only and t not in only: continue
    q=f'path:"notes/{t}"'
    if q in have or not committed(f'notes/{t}/_{t}.md'): continue
    while int(palette[k],16) in used: k+=1
    g['colorGroups'].append({"query":q,"color":{"a":1,"rgb":int(palette[k],16)}}); used.add(int(palette[k],16)); k+=1
json.dump(g,open('.obsidian/graph.json','w'),indent=2)
# job board slices
jb='notes/Job Board/_Job Board.md'; s=open(jb).read()
for t,items in prac.items():
    if only and t not in only: continue
    for it in items:
        if ' Capstone - ' in it['file'] and it['file'][:-3] not in s:
            row=f"| [[_{t}\\|{t}]] | [[{it['file'][:-3]}]] |"
            s=s.replace("\n\n*(The other topics' capstones", "\n"+row+"\n\n*(The other topics' capstones",1)
            print('slice:',t)
open(jb,'w').write(s)
