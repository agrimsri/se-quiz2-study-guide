import json
import re
from collections import Counter, defaultdict
from html import unescape

CDN_BASE = "https://saram.blr1.cdn.digitaloceanspaces.com"

with open('/home/agrim/CODES/STUDY/DL-q2/data/dl_exam_papers.json', 'r', encoding='utf-8') as f:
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
    # Remove script/style blocks
    s = re.sub(r'<(script|style)[^>]*>.*?</\1>', '', s, flags=re.I | re.S)
    # Fix relative img src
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
    # Strip tags other than basic formatting + img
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

def classify_module(plain_text, opts_plain, parent_plain):
    combined = f"{plain_text} {opts_plain} {parent_plain}".lower()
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

with open('/home/agrim/CODES/STUDY/DL-q2/dl/questions_by_module.json', 'w', encoding='utf-8') as f:
    json.dump(dict(by_module), f, ensure_ascii=False)

total_unique = sum(len(v) for v in by_module.values())
print(f"Total unique practiceable DL questions: {total_unique}")
for mod in sorted(by_module.keys()):
    qs = by_module[mod]
    c = Counter(q['qtype'] for q in qs)
    print(f"  {mod}: {len(qs):3d} unique Qs | Types: {dict(c)}")
