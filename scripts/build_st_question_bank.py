import json
import os
import re
from collections import Counter, defaultdict
from difflib import SequenceMatcher
from html import unescape

CDN_BASE = "https://saram.blr1.cdn.digitaloceanspaces.com"

# 1. Parse CS3002 Solution Book (ST-Q01 .. ST-Q95)
with open('/home/agrim/CODES/STUDY/DL-q2/data/st_solution_book.txt', 'r', encoding='utf-8') as f:
    book_text = f.read()

# Strip page footers
book_text = re.sub(r'Software Testing \| Quiz 2 \| PYQ Solutions \| Page \d+ of \d+\s*\x0c?', '\n', book_text)

# Find body section starting at "ST-Q01 ·"
body_start = book_text.find('ST-Q01 ·')
body_end = book_text.find('Appendix A', body_start)
body_text = book_text[body_start:body_end] if body_end != -1 else book_text[body_start:]

# Split into ST-Qxx blocks
blocks = re.split(r'(?=^ST-Q\d{2}\s+·)', body_text, flags=re.M)
pdf_solutions = []

def extract_section(block, header, next_headers):
    pat = rf'^{re.escape(header)}\s*\n(.*?)(?=^(?:{"|".join(map(re.escape, next_headers))})\s*$|\Z)'
    m = re.search(pat, block, flags=re.M | re.S)
    if not m:
        return ''
    return re.sub(r'\s+', ' ', m.group(1)).strip()

ALL_HEADERS = [
    'Formulas / Concepts You Need',
    'How to Start Thinking',
    'Step-by-Step Solution',
    'Final Answer',
    'Memory Trick / Exam Tip'
]

for blk in blocks:
    blk = blk.strip()
    if not blk.startswith('ST-Q'):
        continue
    m_id = re.match(r'^(ST-Q\d{2})\s+·\s+([^\n]+)', blk)
    if not m_id:
        continue
    st_id = m_id.group(1)
    # Question text is between line 2 and "Formulas / Concepts You Need"
    q_part_m = re.search(r'^[^\n]+\n[^\n]+\n(.*?)(?=^Formulas / Concepts You Need)', blk, flags=re.M | re.S)
    q_part = q_part_m.group(1) if q_part_m else ''
    # Remove option lines from q_part for cleaner matching
    q_lines = [l for l in q_part.splitlines() if not re.match(r'^[✓×\s]*\([A-D]\)', l.strip())]
    q_clean = re.sub(r'\s+', ' ', ' '.join(q_lines)).strip()

    sol = {
        'st_id': st_id,
        'q_norm': re.sub(r'[^a-z0-9 ]+', ' ', q_clean.lower()).strip(),
        'concepts': extract_section(blk, 'Formulas / Concepts You Need', ALL_HEADERS),
        'thinking': extract_section(blk, 'How to Start Thinking', ALL_HEADERS),
        'steps': extract_section(blk, 'Step-by-Step Solution', ALL_HEADERS),
        'final_answer': extract_section(blk, 'Final Answer', ALL_HEADERS),
        'tip': extract_section(blk, 'Memory Trick / Exam Tip', ALL_HEADERS),
    }
    pdf_solutions.append(sol)

print(f"Parsed {len(pdf_solutions)} detailed solutions from CS3002 Solution Book.")

# 2. Parse ST Exam Papers JSON
with open('/home/agrim/CODES/STUDY/DL-q2/data/st_exam_papers.json', 'r', encoding='utf-8') as f:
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

ST_MODULE_RULES = [
    ("mod-1", [
        r'\brequirement', r'\bfunctional\b', r'\bnon-functional\b', r'\bregulatory\b',
        r'\bcoupling\b', r'\bcohesion\b', r'\bparameter coupling\b', r'\bstub', r'\bdriver\b',
        r'\bintegration test', r'\bunit test', r'\bregression\b', r'\bverification\b', r'\bvalidation\b'
    ]),
    ("mod-2", [
        r'\bequivalence\b', r'\bpartition', r'\bboundary value\b', r'\bbva\b',
        r'\ball combinations\b', r'\beach choice\b', r'\bpair[- ]wise\b', r'\bbase choice\b',
        r'\binput space\b', r'\binput domain\b', r'\brobust\b', r'\bclasses\b'
    ]),
    ("mod-3", [
        r'\bclause\b', r'\bpredicate\b', r'\btruth table\b', r'\bcnf\b', r'\bdnf\b',
        r'\btautology\b', r'\bsatisfiable\b', r'\bvaluation\b', r'\bdetermine\b',
        r'\bgacc\b', r'\bcacc\b', r'\bracc\b', r'\bgicc\b', r'\bricc\b', r'\bmc/dc\b',
        r'\bactive clause\b', r'\binactive clause\b', r'\blogic coverage\b', r'\bcombinatorial\b'
    ]),
    ("mod-4", [
        r'\bcontrol[- ]flow\b', r'\bcfg\b', r'\bcyclomatic\b', r'\bedge[- ]pair\b',
        r'\bprime path\b', r'\bnode coverage\b', r'\bedge coverage\b', r'\bsubsum',
        r'\btest path\b', r'\bsimple path\b', r'\bminimum.*path', r'\bgraph coverage\b'
    ]),
    ("mod-5", [
        r'\bdata[- ]flow\b', r'\bdef\(', r'\buse\(', r'\bc-use\b', r'\bp-use\b',
        r'\bdef-clear\b', r'\bdu-path\b', r'\ball-defs\b', r'\ball-uses\b', r'\ball-du-paths\b',
        r'\bdefinition\b'
    ]),
    ("mod-6", [
        r'\bsymbolic\b', r'\bconcolic\b', r'\bdart\b', r'\bpath constraint\b',
        r'\bpath condition\b', r'\bsmt\b', r'\bsolver\b', r'\bbranch flipping\b',
        r'\bsymbolic state\b', r'\bconcrete\b'
    ])
]

def classify_module(plain_text, opts_plain, parent_plain):
    combined = f"{plain_text} {opts_plain} {parent_plain}".lower()
    scores = {}
    for mod, pats in ST_MODULE_RULES:
        s = sum(1 for p in pats if re.search(p, combined))
        if s > 0:
            scores[mod] = s
    if not scores:
        return "mod-7"
    return max(scores.items(), key=lambda x: x[1])[0]

def match_pdf_solution(qplain, parent_plain):
    combined_q = f"{parent_plain} {qplain}".strip()
    if not combined_q:
        return None
    q_norm = re.sub(r'[^a-z0-9 ]+', ' ', qplain.lower()).strip()
    c_norm = re.sub(r'[^a-z0-9 ]+', ' ', combined_q.lower()).strip()
    if len(c_norm) < 12:
        return None
    best_score = 0.0
    best_sol = None
    for sol in pdf_solutions:
        if not sol['q_norm']:
            continue
        w2 = set(sol['q_norm'].split())
        if not w2:
            continue
        w1 = set(c_norm.split())
        jacc = len(w1 & w2) / len(w1 | w2)
        w1_q = set(q_norm.split())
        jacc_q = len(w1_q & w2) / len(w1_q | w2) if w1_q else 0
        best_j = max(jacc, jacc_q)
        if best_j < 0.28:
            continue
        r1 = SequenceMatcher(None, q_norm[:220], sol['q_norm'][:220]).ratio() if q_norm else 0
        r2 = SequenceMatcher(None, c_norm[:220], sol['q_norm'][:220]).ratio()
        score = 0.5 * best_j + 0.5 * max(r1, r2)
        if score > best_score:
            best_score = score
            best_sol = sol
    if best_score >= 0.45 and best_sol:
        return {
            'st_id': best_sol['st_id'],
            'concepts': best_sol['concepts'],
            'thinking': best_sol['thinking'],
            'steps': best_sol['steps'],
            'final_answer': best_sol['final_answer'],
            'tip': best_sol['tip']
        }
    return None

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
        correct_labels = []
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
            is_corr = bool(o.get('is_correct') == 1)
            if is_corr:
                correct_labels.append(oplain or f'Option {chr(65 + oi)}')
            opts_clean.append({
                'html': ohtml,
                'image': oimg if oimg else None,
                'is_correct': is_corr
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
            sol = match_pdf_solution(qplain, parent_plain)
            if not sol:
                ans_text = ', '.join(correct_labels) if correct_labels else (
                    f"{q.get('value_start')} to {q.get('value_end')}" if q.get('value_start') is not None else "Check marked option"
                )
                sol = {
                    'st_id': None,
                    'concepts': '',
                    'thinking': '',
                    'steps': '',
                    'final_answer': ans_text,
                    'tip': ''
                }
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
                'solution': sol,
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

os.makedirs('/home/agrim/CODES/STUDY/DL-q2/st', exist_ok=True)
with open('/home/agrim/CODES/STUDY/DL-q2/st/questions_by_module.json', 'w', encoding='utf-8') as f:
    json.dump(dict(by_module), f, ensure_ascii=False)

total_unique = sum(len(v) for v in by_module.values())
matched_pdf = sum(1 for v in by_module.values() for q in v if q['solution']['st_id'])
print(f"Total unique practiceable ST questions: {total_unique} | Matched to CS3002 Solution Book: {matched_pdf}")
for mod in sorted(by_module.keys()):
    qs = by_module[mod]
    c = Counter(q['qtype'] for q in qs)
    m = sum(1 for q in qs if q['solution']['st_id'])
    print(f"  {mod}: {len(qs):3d} unique Qs ({m} w/ PDF solution) | Types: {dict(c)}")
