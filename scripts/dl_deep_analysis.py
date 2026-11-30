import json
import re
from collections import Counter
from html import unescape

with open('/home/agrim/CODES/STUDY/DL-q2/data/dl_exam_papers.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

def clean_html(html_str):
    if not html_str:
        return ''
    text = re.sub(r'<img[^>]*>', ' [IMG] ', str(html_str))
    text = re.sub(r'<br\s*/?>', '\n', text)
    text = re.sub(r'<[^>]+>', ' ', text)
    text = unescape(text)
    text = re.sub(r'\s+', ' ', text).strip()
    return text

def extract_q_text(q):
    parts = []
    for t in (q.get('question_texts') or []):
        if isinstance(t, dict):
            parts.append(clean_html(t.get('text', '')))
        else:
            parts.append(clean_html(str(t)))
    if not parts:
        for k in ['question_text_1', 'question_text_2', 'question_text_3', 'question_text_4', 'question_text_5']:
            if q.get(k):
                parts.append(clean_html(q[k]))
    return ' '.join(p for p in parts if p).strip()

DL_TOPICS = [
    ("1. Perceptron, MLP & Universal Approx", [
        r'\bperceptron\b', r'\bmcculloch', r'\bpitts\b', r'\blinearly separable\b',
        r'\bxor\b', r'\bmultilayer\b', r'\bmlp\b', r'\buniversal approximation\b',
        r'\bactivation\b', r'\bsigmoid\b', r'\btanh\b', r'\brelu\b', r'\bleaky relu\b',
        r'\bsoftmax\b', r'\bswish\b', r'\bgelu\b', r'\bthreshold\b', r'\bheaviside\b'
    ]),
    ("2. Backpropagation & Gradient Flow", [
        r'\bbackprop', r'\bchain rule\b', r'\bvanishing gradient', r'\bexploding gradient',
        r'\bgradient\b', r'\bjacobian\b', r'\bhessian\b', r'\bpartial derivative\b',
        r'\bdead relu\b', r'\bdying relu\b', r'\bgradient clipping\b', r'\bcomputational graph\b'
    ]),
    ("3. Optimization & Regularization", [
        r'\bsgd\b', r'\bmomentum\b', r'\bnesterov\b', r'\badagrad\b', r'\brmsprop\b',
        r'\badam\b', r'\blearning rate\b', r'\bbatch norm', r'\blayer norm',
        r'\bdropout\b', r'\bl1\b', r'\bl2\b', r'\bweight decay\b', r'\bregulariz',
        r'\bearly stopping\b', r'\bxavier\b', r'\bglorot\b', r'\bhe initialization\b',
        r'\boverfitting\b', r'\bunderfitting\b', r'\bbias[- ]variance\b', r'\bmini[- ]batch\b'
    ]),
    ("4. CNNs & Computer Vision", [
        r'\bcnn\b', r'\bconvolu', r'\bkernel\b', r'\bfilter\b', r'\bstride\b',
        r'\bpadding\b', r'\bpooling\b', r'\bmaxpool\b', r'\breceptive field\b',
        r'\bresnet\b', r'\bskip connection\b', r'\bresidual\b', r'\bvgg\b', r'\balexnet\b',
        r'\binception\b', r'\bgooglenet\b', r'\bfeature map\b', r'\b1x1\b', r'\bdepthwise\b'
    ]),
    ("5. RNNs, LSTM, GRU & Seq2Seq", [
        r'\brnn\b', r'\brecurrent\b', r'\blstm\b', r'\bgru\b', r'\bbptt\b',
        r'\bforget gate\b', r'\binput gate\b', r'\boutput gate\b', r'\bcell state\b',
        r'\bhidden state\b', r'\bseq2seq\b', r'\bencoder[- ]decoder\b', r'\bteacher forcing\b',
        r'\bbidirectional\b', r'\btime step\b'
    ]),
    ("6. Attention, Transformers & LLMs", [
        r'\battention\b', r'\bself[- ]attention\b', r'\bmulti[- ]head\b', r'\btransformer\b',
        r'\bquery\b', r'\bkey\b', r'\bvalue\b', r'\bpositional encoding\b',
        r'\bbert\b', r'\bgpt\b', r'\bmasked\b', r'\bscaled dot[- ]product\b', r'\btoken\b'
    ]),
    ("7. Autoencoders, GANs & Generative", [
        r'\bautoencoder\b', r'\bvae\b', r'\bvariational\b', r'\belbo\b', r'\bkl divergence\b',
        r'\breparameterization\b', r'\bgan\b', r'\bgenerator\b', r'\bdiscriminator\b',
        r'\bmode collapse\b', r'\bminimax\b', r'\bdenoising\b', r'\bsparse autoencoder\b',
        r'\bbottleneck\b', r'\blatent\b', r'\bwgan\b', r'\bdiffusion\b'
    ])
]

def classify_q(text, opts):
    combined = (text + ' ' + opts).lower()
    scores = {}
    for topic, pats in DL_TOPICS:
        s = sum(1 for p in pats if re.search(p, combined))
        if s > 0:
            scores[topic] = s
    if not scores:
        return "8. General / Loss & Info Theory"
    return max(scores.items(), key=lambda x: x[1])[0]

qtypes = Counter()
marks = Counter()
topic_all = Counter()
topic_marks = Counter()
unique_qs = {}
papers_count = 0
total_qs = 0
summaries = []

for b in data.get('bundles', []):
    bname = b.get('bundle_name') or b.get('name') or str(b.get('bundle_id'))
    for p in b.get('papers', []):
        papers_count += 1
        sm = (p.get('summary_markdown') or '').strip()
        if sm:
            summaries.append((bname, p.get('question_paper_name', ''), sm))
        for q in p.get('questions', []):
            total_qs += 1
            qt = q.get('question_type', 'MCQ')
            mk = float(q.get('total_mark') or 0)
            qtypes[qt] += 1
            marks[str(mk)] += 1
            text = extract_q_text(q)
            opts = q.get('options') or []
            opts_text = ' | '.join(clean_html(o.get('option_text', '')) for o in opts)
            correct = [clean_html(o.get('option_text', '')) for o in opts if o.get('is_correct') == 1]
            topic = classify_q(text, opts_text)
            topic_all[topic] += 1
            topic_marks[topic] += mk

            norm = re.sub(r'\s+', ' ', text.lower()).strip()
            if norm not in unique_qs:
                unique_qs[norm] = {
                    'text': text,
                    'qtype': qt,
                    'mark': mk,
                    'topic': topic,
                    'options': [clean_html(o.get('option_text', '')) for o in opts],
                    'correct': correct,
                    'val_start': q.get('value_start'),
                    'val_end': q.get('value_end'),
                    'count': 0
                }
            unique_qs[norm]['count'] += 1

unique_list = sorted(unique_qs.values(), key=lambda x: x['count'], reverse=True)
topic_unique = Counter(q['topic'] for q in unique_list)

report = {
    'total_bundles': len(data.get('bundles', [])),
    'total_papers': papers_count,
    'total_questions': total_qs,
    'unique_questions_count': len(unique_list),
    'qtypes': dict(qtypes),
    'marks': dict(marks),
    'topic_all': dict(topic_all),
    'topic_marks': dict(topic_marks),
    'topic_unique': dict(topic_unique),
    'top_repeated': unique_list[:30],
    'all_unique': unique_list
}

with open('/home/agrim/CODES/STUDY/DL-q2/data/dl_analysis_report.json', 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=2)

print(f"Bundles: {report['total_bundles']} | Papers: {papers_count} | Total Qs: {total_qs} | Unique Texts: {len(unique_list)}")
print("Qtypes:", dict(qtypes))
print("\n--- DL Topic Distribution ---")
for t in sorted(topic_all.keys()):
    print(f"  {t:38s} | All: {topic_all[t]:4d} ({topic_all[t]/total_qs*100:5.1f}%) | Unique: {topic_unique[t]:3d} | Marks: {topic_marks[t]:6.0f}")

print("\n--- Latest Summary Headings ---")
for bname, pname, sm in summaries[:2]:
    heads = [l for l in sm.splitlines() if l.startswith('#')]
    print(f"{bname} | {pname}: {heads[:15]}")
