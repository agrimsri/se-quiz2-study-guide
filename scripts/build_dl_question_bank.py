import json
import re
from collections import Counter, defaultdict
from html import unescape

CDN_BASE = "https://saram.blr1.cdn.digitaloceanspaces.com"

with open('/home/agrim/CODES/STUDY/DL-q2/data/dl_exam_papers.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

def clean_html(html_str):
    if not html_str:
        return ''
    # Keep <img> tags? Better: extract base64/url images separately or keep inline <img> if base64
    text = str(html_str)
    text = re.sub(r'<br\s*/?>', '\n', text)
    text = re.sub(r'<[^>]+>', ' ', text)
    text = unescape(text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def extract_inline_imgs(html_str):
    if not html_str:
        return []
    return re.findall(r'<img[^>]+src=["\']([^"\']+)["\']', str(html_str))

def extract_q_text(q):
    parts = []
    inline_imgs = []
    for t in (q.get('question_texts') or []):
        raw = t.get('text', '') if isinstance(t, dict) else str(t)
        inline_imgs.extend(extract_inline_imgs(raw))
        c = clean_html(raw)
        if c:
            parts.append(c)
    if not parts:
        for k in ['question_text_1', 'question_text_2', 'question_text_3', 'question_text_4', 'question_text_5']:
            if q.get(k):
                inline_imgs.extend(extract_inline_imgs(q[k]))
                c = clean_html(q[k])
                if c:
                    parts.append(c)
    return ' '.join(parts).strip(), inline_imgs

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

MODULE_RULES = [
    ("mod-1", [
        r'\bbias\b', r'\bvariance\b', r'\bbagging\b', r'\bensemble\b', r'\bcovariance\b',
        r'\birreducible\b', r'\btradeoff\b', r'\btrade-off\b', r'\bunderfit', r'\boverfit'
    ]),
    ("mod-2", [
        r'\brmsprop\b', r'\badagrad\b', r'\badadelta\b', r'\badam\b', r'\badamax\b', r'\bnadam\b',
        r'\bmomentum\b', r'\bnesterov\b', r'\bbacktracking\b', r'\bline search\b', r'\bcyclical\b',
        r'\btriangular\b', r'\blearning rate\b', r'\bsgd\b', r'\bgradient descent\b', r'\bstep size\b',
        r'\boptimizer\b', r'\barmijo\b', r'\bhalf-cycle\b'
    ]),
    ("mod-3", [
        r'\bdropout\b', r'\bregulariz', r'\bl1\b', r'\bl2\b', r'\bweight decay\b',
        r'\bearly stopping\b', r'\bbinomial\b', r'\bmask\b', r'\binverted dropout\b', r'\bbatch norm',
        r'\blayer norm', r'\baugmentation\b'
    ]),
    ("mod-4", [
        r'\bsigmoid\b', r'\btanh\b', r'\brelu\b', r'\bleaky\b', r'\bactivation\b',
        r'\bbackprop', r'\bchain rule\b', r'\bvanishing\b', r'\bexploding\b', r'\bdead\b',
        r'\bdying\b', r'\bderivative\b', r'\bgradient\b', r'\bperceptron\b', r'\bxor\b',
        r'\bswish\b', r'\bgelu\b'
    ]),
    ("mod-5", [
        r'\bsoftmax\b', r'\bcross[- ]entropy\b', r'\blogit', r'\bmulticlass\b', r'\bone-hot\b',
        r'\bkl divergence\b', r'\bprobability\b', r'\bentropy\b', r'\bmse\b', r'\bloss\b'
    ]),
    ("mod-6", [
        r'\bcnn\b', r'\bconvolu', r'\bfilter\b', r'\bkernel\b', r'\bstride\b', r'\bpadding\b',
        r'\bpooling\b', r'\bmaxpool\b', r'\breceptive field\b', r'\bresnet\b', r'\binception\b',
        r'\bbottleneck\b', r'\b1\s*[x×]\s*1\b', r'\bfeature map\b', r'\bparameter', r'\bchannels?\b',
        r'\bspatial\b'
    ])
]

def classify_module(text, opts_text, parent_text):
    combined = f"{text} {opts_text} {parent_text}".lower()
    scores = {}
    for mod, pats in MODULE_RULES:
        s = sum(1 for p in pats if re.search(p, combined))
        if s > 0:
            scores[mod] = s
    if not scores:
        return "mod-7"
    return max(scores.items(), key=lambda x: x[1])[0]

unique_bank = {}

for b in data.get('bundles', []):
    for p in b.get('papers', []):
        pname = p.get('question_paper_name', '')
        year = p.get('year')
        # Map parent_question_id -> parent text & images
        parents = {}
        for q in p.get('questions', []):
            if q.get('question_type') == 'COMPREHENSION':
                ptxt, pinline = extract_q_text(q)
                pimgs = extract_q_images(q) + pinline
                parents[q.get('id')] = {'text': ptxt, 'images': list(dict.fromkeys(pimgs))}

        for q in p.get('questions', []):
            qt = q.get('question_type', 'MCQ')
            if qt == 'COMPREHENSION':
                continue
            qtext, inline_imgs = extract_q_text(q)
            if 'ARE YOU SURE YOU HAVE TO WRITE EXAM' in qtext.upper():
                continue

            qimgs = list(dict.fromkeys(extract_q_images(q) + inline_imgs))
            pid = q.get('parent_question_id')
            parent_obj = parents.get(pid) if pid else None
            parent_text = parent_obj['text'] if parent_obj else ''
            parent_imgs = parent_obj['images'] if parent_obj else []

            opts_raw = q.get('options') or []
            opts_clean = []
            for o in opts_raw:
                otxt = clean_html(o.get('option_text', ''))
                oimg = o.get('option_image_url') or o.get('option_image')
                if oimg and not str(oimg).startswith('http'):
                    oimg = CDN_BASE + (oimg if str(oimg).startswith('/') else '/' + str(oimg))
                opts_clean.append({
                    'text': otxt,
                    'image': oimg if oimg else None,
                    'is_correct': bool(o.get('is_correct') == 1)
                })

            opts_text = ' | '.join(o['text'] for o in opts_clean if o['text'])
            mod = classify_module(qtext, opts_text, parent_text)

            sig = (
                re.sub(r'\s+', ' ', qtext.lower()).strip(),
                tuple(qimgs),
                tuple(o['text'] for o in opts_clean),
                qt
            )

            if sig not in unique_bank:
                unique_bank[sig] = {
                    'module': mod,
                    'qtype': qt,
                    'mark': float(q.get('total_mark') or 0),
                    'text': qtext,
                    'images': qimgs,
                    'parent_text': parent_text,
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

with open('/home/agrim/CODES/STUDY/DL-q2/dl/questions_by_module.json', 'w', encoding='utf-8') as f:
    json.dump(dict(by_module), f, ensure_ascii=False)

total_unique = sum(len(v) for v in by_module.values())
print(f"Total unique practiceable DL questions: {total_unique}")
for mod in sorted(by_module.keys()):
    qs = by_module[mod]
    c = Counter(q['qtype'] for q in qs)
    print(f"  {mod}: {len(qs):3d} unique Qs | Types: {dict(c)}")
