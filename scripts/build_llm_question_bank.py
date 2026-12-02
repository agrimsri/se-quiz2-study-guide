import json
import re
from collections import Counter, defaultdict
from html import unescape

CDN_BASE = "https://saram.blr1.cdn.digitaloceanspaces.com"

with open('/home/agrim/CODES/STUDY/DL-q2/data/llm_exam_papers.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

def clean_plain(html_str):
    if not html_str:
        return ''
    text = re.sub(r'<img[^>]*>', ' ', str(html_str))
    text = re.sub(r'<[^>]+>', ' ', text)
    text = unescape(text)
    return re.sub(r'\s+', ' ', text).strip()

def sanitize_rich_html(html_str):
    if not html_str:
        return ''
    s = str(html_str)
    s = re.sub(r'<(script|style)[^>]*>.*?</\1>', '', s, flags=re.I | re.S)
    def fix_img(m):
        tag = m.group(0)
        src_m = re.search(r'src=["\']([^"\']+)["\']', tag, flags=re.I)
        if not src_m:
            return ''
        src = src_m.group(1)
        if not src.startswith('http') and not src.startswith('data:'):
            src = CDN_BASE + (src if src.startswith('/') else '/' + src)
        return f'<img src="{src}" class="inline-eq-img" loading="lazy" alt="equation" />'
    s = re.sub(r'<img[^>]*>', fix_img, s, flags=re.I)
    s = re.sub(r'<(?!/?(b|strong|i|em|code|pre|br|p|ul|ol|li|sub|sup|img)\b)[^>]+>', ' ', s, flags=re.I)
    s = re.sub(r'\s+', ' ', s).strip()
    return s

def extract_q_content(q):
    rich_parts = []
    plain_parts = []
    for t in (q.get('question_texts') or []):
        raw = t.get('text', '') if isinstance(t, dict) else str(t)
        r = sanitize_rich_html(raw)
        p = clean_plain(raw)
        if r:
            rich_parts.append(r)
        if p:
            plain_parts.append(p)
    if not rich_parts:
        for k in ['question_text_1', 'question_text_2', 'question_text_3', 'question_text_4', 'question_text_5']:
            if q.get(k):
                r = sanitize_rich_html(q[k])
                p = clean_plain(q[k])
                if r:
                    rich_parts.append(r)
                if p:
                    plain_parts.append(p)
    return '<br/>'.join(rich_parts).strip(), ' '.join(plain_parts).strip()

def extract_q_images(q):
    urls = []
    imgs = q.get('images')
    if isinstance(imgs, dict):
        for u in (imgs.get('question_image_url') or []):
            if u:
                urls.append(u if u.startswith('http') else CDN_BASE + (u if u.startswith('/') else '/' + u))
    elif isinstance(imgs, list):
        for item in imgs:
            if isinstance(item, list):
                for u in item:
                    if isinstance(u, str) and ('/' in u or '.' in u):
                        urls.append(u if u.startswith('http') else CDN_BASE + (u if u.startswith('/') else '/' + u))
            elif isinstance(item, str) and ('/' in item or '.' in item):
                urls.append(item if item.startswith('http') else CDN_BASE + (item if item.startswith('/') else '/question_images/' + item))
    return list(dict.fromkeys(urls))

LLM_MODULE_RULES = [
    ("mod-1", [
        r'\btokeniz', r'\bbpe\b', r'\bbyte pair', r'\bwordpiece\b', r'\bunigram\b',
        r'\bsubword\b', r'\bvocabulary\b', r'\bvocab\b', r'\bmerge\b', r'\bsegment',
        r'\bpositional encoding\b', r'\bembedding\b', r'\bsentencepiece\b', r'\bcorpus\b'
    ]),
    ("mod-2", [
        r'\battention\b', r'\bself[- ]attention\b', r'\bcross[- ]attention\b', r'\bmulti[- ]head\b',
        r'\bquery\b', r'\bkey\b', r'\bvalue\b', r'\bsoftmax\b.*\bmask', r'\bcausal mask',
        r'\blayer\s*norm', r'\bbatch\s*norm', r'\badd\s*&\s*norm', r'\bresidual\b', r'\bfeed[- ]forward\b',
        r'\bffn\b', r'\bd_k\b', r'\bd_model\b', r'\btransformer\b', r'\bencoder\b', r'\bdecoder\b',
        r'\brnn\b', r'\bscaled dot\b', r'\bparallel\b'
    ]),
    ("mod-3", [
        r'\bbert\b', r'\bmlm\b', r'\bmasked language\b', r'\bnsp\b', r'\bnext sentence\b',
        r'\bt5\b', r'\bspan corruption\b', r'\bsentinel\b', r'\btext-to-text\b',
        r'\bbart\b', r'\bdenoising\b', r'\bgpt\b', r'\bpre-train', r'\bpretrain',
        r'\bautoregressive\b', r'\bbidirectional\b', r'\b\[mask\]\b'
    ]),
    ("mod-4", [
        r'\bfine-tun', r'\bfinetun', r'\badapter\b', r'\blora\b', r'\bpeft\b',
        r'\bzero-shot\b', r'\bfew-shot\b', r'\bin-context\b', r'\bprompt',
        r'\btransfer\b', r'\bclassification\b', r'\binstruction\b', r'\brlhf\b',
        r'\bcheckpoint\b', r'\bdown-?stream\b'
    ]),
    ("mod-5", [
        r'\bsampling\b', r'\btemperature\b', r'\bnucleus\b', r'\btop[- ]?p\b', r'\btop[- ]?k\b',
        r'\bgreedy\b', r'\bbeam search\b', r'\bdecod', r'\blogit', r'\bperplexity\b',
        r'\btask sampling\b', r'\bp_m\b', r'\bentropy\b'
    ])
]

def classify_module(plain_text, opts_plain, parent_plain):
    combined = f"{plain_text} {opts_plain} {parent_plain}".lower()
    scores = {}
    for mod, pats in LLM_MODULE_RULES:
        s = sum(1 for p in pats if re.search(p, combined))
        if s > 0:
            scores[mod] = s
    if not scores:
        return "mod-6"
    return max(scores.items(), key=lambda x: x[1])[0]

papers = []
if 'papers' in data:
    papers = data['papers']
elif 'bundles' in data:
    for b in data['bundles']:
        papers.extend(b.get('papers', []))

unique_bank = {}

for p in papers:
    pname = p.get('question_paper_name', '')
    parents = {}
    for q in p.get('questions', []):
        if q.get('question_type') == 'COMPREHENSION':
            prich, pplain = extract_q_content(q)
            pimgs = extract_q_images(q)
            parents[q.get('id')] = {'html': prich, 'plain': pplain, 'images': pimgs}

    for q in p.get('questions', []):
        qt = q.get('question_type', 'MCQ')
        if qt == 'COMPREHENSION':
            continue
        qhtml, qplain = extract_q_content(q)
        if 'ARE YOU SURE YOU HAVE TO WRITE EXAM' in qplain.upper():
            continue

        qimgs = extract_q_images(q)
        pid = q.get('parent_question_id')
        parent_obj = parents.get(pid) if pid else None
        parent_html = parent_obj['html'] if parent_obj else ''
        parent_plain = parent_obj['plain'] if parent_obj else ''
        parent_imgs = parent_obj['images'] if parent_obj else []

        opts_raw = q.get('options') or []
        opts_clean = []
        opts_plain_list = []
        for oi, o in enumerate(opts_raw):
            ohtml = sanitize_rich_html(o.get('option_text', ''))
            oplain = clean_plain(o.get('option_text', ''))
            oimg = o.get('option_image_url') or o.get('option_image')
            if oimg and not str(oimg).startswith('http') and not str(oimg).startswith('data:'):
                oimg = CDN_BASE + (oimg if str(oimg).startswith('/') else '/' + str(oimg))
            if not ohtml and not oimg:
                lbl = o.get('option_number') or chr(65 + oi)
                ohtml = f'Option {lbl}'
                oplain = ohtml
            opts_clean.append({
                'html': ohtml,
                'image': oimg if oimg else None,
                'is_correct': bool(o.get('is_correct') == 1)
            })
            if oplain:
                opts_plain_list.append(oplain)

        mod = classify_module(qplain, ' | '.join(opts_plain_list), parent_plain)

        sig = (
            re.sub(r'\s+', ' ', qplain.lower()).strip(),
            tuple(qimgs),
            tuple(o['html'] for o in opts_clean),
            qt
        )

        if sig not in unique_bank:
            unique_bank[sig] = {
                'module': mod,
                'qtype': qt,
                'mark': float(q.get('total_mark') or 0),
                'html': qhtml,
                'images': qimgs,
                'parent_html': parent_html,
                'parent_images': parent_imgs,
                'options': opts_clean,
                'val_start': q.get('value_start'),
                'val_end': q.get('value_end'),
                'count': 0,
                'papers': []
            }
        unique_bank[sig]['count'] += 1
        if pname and pname not in unique_bank[sig]['papers']:
            unique_bank[sig]['papers'].append(pname)

by_module = defaultdict(list)
for item in unique_bank.values():
    by_module[item['module']].append(item)

for mod in by_module:
    by_module[mod].sort(key=lambda x: (-x['count'], x['qtype']))

import os
os.makedirs('/home/agrim/CODES/STUDY/DL-q2/llm', exist_ok=True)
with open('/home/agrim/CODES/STUDY/DL-q2/llm/questions_by_module.json', 'w', encoding='utf-8') as f:
    json.dump(dict(by_module), f, ensure_ascii=False)

total_unique = sum(len(v) for v in by_module.values())
print(f"Total unique practiceable LLM questions: {total_unique}")
for mod in sorted(by_module.keys()):
    qs = by_module[mod]
    c = Counter(q['qtype'] for q in qs)
    print(f"  {mod}: {len(qs):3d} unique Qs | Types: {dict(c)}")
