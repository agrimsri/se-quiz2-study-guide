import json
import re
from collections import Counter, defaultdict
from html import unescape

with open('/home/agrim/CODES/STUDY/DL-q2/data/exam_papers.json', 'r', encoding='utf-8') as f:
    data = json.load(f)

def clean_html(html_str):
    if not html_str:
        return ''
    text = re.sub(r'<img[^>]*>', ' [IMG] ', html_str)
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
    return ' '.join(p for p in parts if p).strip()

TOPIC_RULES = [
    ("1. SDLC & Agile / Scrum", [
        r'\bsdlc\b', r'\bwaterfall\b', r'\bspiral\b', r'\bagile\b', r'\bscrum\b',
        r'\bsprint\b', r'\bvelocity\b', r'\bkanban\b', r'\bprototyp', r'\bincremental\b',
        r'\biterative\b', r'\bmaintenance\b', r'\bdevops\b', r'\bextreme programming\b', r'\bxp\b',
        r'\bretrospective\b', r'\bstandup\b', r'\bburndown\b', r'\bproduct backlog\b', r'\bsmoke\b',
        r'\bv-model\b', r'\brad\b', r'\bthrowaway\b', r'\bevolutionary\b', r'\bprocess model\b'
    ]),
    ("2. Requirements & User Stories", [
        r'\brequirement', r'\belicitation\b', r'\bstakeholder\b', r'\buser stor', r'\bsmart\b',
        r'\binvest\b', r'\bgold plating\b', r'\bbdd\b', r'\bgiven\b.*\bwhen\b.*\bthen\b',
        r'\binterview\b', r'\bquestionnaire\b', r'\bethnograph', r'\bfunctional\b', r'\bnon-functional\b',
        r'\bacceptance criteria\b', r'\bsrs\b', r'\buse case\b', r'\bclient\b', r'\bfocus group\b'
    ]),
    ("3. Usability, UX & Interaction Design", [
        r'\busability\b', r'\bheuristic\b', r'\bnielsen\b', r'\baffordance\b', r'\bsignifier\b',
        r'\blearnability\b', r'\bmemorability\b', r'\bvisibility\b', r'\bfeedback\b',
        r'\bconstraint\b', r'\bmapping\b', r'\bconsistency\b', r'\buser interface\b', r'\bux\b',
        r'\bprimary user\b', r'\bsecondary user\b', r'\btertiary user\b', r'\bcognitive\b', r'\bpersona\b'
    ]),
    ("4. Architecture, Design & SOLID", [
        r'\bsolid\b', r'\bsingle responsibility\b', r'\bopen[- ]closed\b', r'\bliskov\b',
        r'\binterface segregation\b', r'\bdependency inversion\b', r'\bcoupling\b', r'\bcohesion\b',
        r'\bpattern\b', r'\bsingleton\b', r'\bfactory\b', r'\bbuilder\b', r'\bobserver\b',
        r'\badapter\b', r'\bdecorator\b', r'\bstrategy\b', r'\bfacade\b', r'\bmvc\b',
        r'\barchitecture\b', r'\blayered\b', r'\bpipe[- ]and[- ]filter\b', r'\bmicroservice\b',
        r'\bmodular', r'\binformation hiding\b', r'\binterface\b', r'\bpolymorphism\b',
        r'\bencapsulation\b', r'\binheritance\b', r'\babstraction\b', r'\brefactor'
    ]),
    ("5. UML & Object-Oriented Modeling", [
        r'\buml\b', r'\bclass diagram\b', r'\bsequence diagram\b', r'\bactivity diagram\b',
        r'\bstate\s*(machine|chart)?\s*diagram\b', r'\buse case diagram\b', r'\bcomponent diagram\b',
        r'\bdeployment diagram\b', r'\baggregation\b', r'\bcomposition\b', r'\bassociation\b',
        r'\bgeneralization\b', r'\brealization\b', r'\bmultiplicity\b', r'\bactor\b', r'\blifeline\b'
    ]),
    ("6. Testing, Debugging & Quality", [
        r'\btest', r'\bdebug', r'\berror\b', r'\bfault\b', r'\bfailure\b', r'\bdefect\b',
        r'\bverification\b', r'\bvalidation\b', r'\bregression\b', r'\bunit\b', r'\bintegration\b',
        r'\bsystem test', r'\bacceptance\b', r'\bblack[- ]box\b', r'\bwhite[- ]box\b',
        r'\bequivalence\b', r'\bboundary value\b', r'\bbacktracking\b', r'\bcause elimination\b',
        r'\bbrute force\b', r'\bassertion\b', r'\bmock\b', r'\bstub\b', r'\bdriver\b', r'\balpha\b', r'\bbeta\b'
    ]),
    ("7. Metrics, Estimation, Risk & Git", [
        r'\bcyclomatic\b', r'\bmccabe\b', r'\bcocomo\b', r'\bfunction point\b', r'\bhalstead\b',
        r'\bmetric\b', r'\bcomplexity\b', r'\brisk\b', r'\brmmm\b', r'\bmitigation\b',
        r'\bpert\b', r'\bcpm\b', r'\bcritical path\b', r'\bgit\b', r'\bversion control\b',
        r'\bcommit\b', r'\bbranch\b', r'\bmerge\b', r'\bkloc\b', r'\bloc\b', r'\beffort\b',
        r'\bperson[- ]month\b', r'\bschedule\b', r'\bestimat'
    ])
]

def classify_question(text, opts_text):
    combined = (text + ' ' + opts_text).lower()
    scores = {}
    for topic, patterns in TOPIC_RULES:
        score = sum(1 for p in patterns if re.search(p, combined))
        if score > 0:
            scores[topic] = score
    if not scores:
        return "8. General / Other"
    return max(scores.items(), key=lambda x: x[1])[0]

unique_qs = {}
topic_counts_all = Counter()
topic_marks_all = Counter()
qtype_counts = Counter()
bundle_topic = defaultdict(Counter)
math_questions = []

for p in data['papers']:
    bundle = p.get('bundle', 'Unknown')
    year = p.get('year')
    for q in p.get('questions', []):
        qtype = q.get('question_type', 'MCQ')
        mark = float(q.get('total_mark') or 0)
        qtext = extract_q_text(q)
        opts = q.get('options') or []
        opts_text = ' | '.join(clean_html(o.get('option_text', '')) for o in opts)
        correct_opts = [clean_html(o.get('option_text', '')) for o in opts if o.get('is_correct') == 1]
        
        topic = classify_question(qtext, opts_text)
        topic_counts_all[topic] += 1
        topic_marks_all[topic] += mark
        qtype_counts[qtype] += 1
        bundle_topic[bundle][topic] += 1
        
        norm_key = re.sub(r'\s+', ' ', qtext.lower()).strip()
        if norm_key not in unique_qs:
            unique_qs[norm_key] = {
                'text': qtext,
                'qtype': qtype,
                'mark': mark,
                'topic': topic,
                'options': [clean_html(o.get('option_text', '')) for o in opts],
                'correct': correct_opts,
                'has_image': bool(q.get('images') or q.get('question_images_json') or '[IMG]' in qtext),
                'count': 0,
                'bundles': set(),
                'years': set()
            }
        unique_qs[norm_key]['count'] += 1
        unique_qs[norm_key]['bundles'].add(bundle)
        if year:
            unique_qs[norm_key]['years'].add(year)

        is_math = bool(re.search(r'(calculate|compute|how many|velocity|cyclomatic|cocomo|kloc|effort|edges|nodes|regions|predicates|formula|v\(g\)|story points|person-months|defects|mtbf|availability|complexity|function point)', qtext.lower()))
        if is_math and norm_key not in [m['norm_key'] for m in math_questions]:
            math_questions.append({
                'norm_key': norm_key,
                'text': qtext,
                'topic': topic,
                'qtype': qtype,
                'options': [clean_html(o.get('option_text', '')) for o in opts],
                'correct': correct_opts,
            })

unique_list = []
for k, v in unique_qs.items():
    v_copy = dict(v)
    v_copy['bundles'] = sorted(list(v['bundles']))
    v_copy['years'] = sorted(list(v['years']))
    unique_list.append(v_copy)

unique_list.sort(key=lambda x: x['count'], reverse=True)
topic_counts_unique = Counter(q['topic'] for q in unique_list)

report = {
    'total_papers': len(data['papers']),
    'total_questions': sum(topic_counts_all.values()),
    'unique_questions_count': len(unique_list),
    'qtype_counts': dict(qtype_counts),
    'topic_counts_all': dict(topic_counts_all),
    'topic_marks_all': dict(topic_marks_all),
    'topic_counts_unique': dict(topic_counts_unique),
    'top_repeated_questions': unique_list[:35],
    'math_questions_count': len(math_questions),
    'math_questions': math_questions,
    'all_unique_questions': unique_list
}

with open('/home/agrim/CODES/STUDY/DL-q2/data/analysis_report.json', 'w', encoding='utf-8') as f:
    json.dump(report, f, ensure_ascii=False, indent=2)

print(f"Total Papers: {report['total_papers']}")
print(f"Total Questions: {report['total_questions']}")
print(f"Unique Questions: {report['unique_questions_count']}")
print(f"Math/Calculation Unique Questions: {report['math_questions_count']}")
print("\n--- Topic Distribution (All 1,144 Qs | Unique Qs | Total Marks) ---")
for t in sorted(topic_counts_all.keys()):
    print(f"  {t:40s} | All: {topic_counts_all[t]:4d} ({topic_counts_all[t]/11.44:5.1f}%) | Unique: {topic_counts_unique[t]:3d} | Marks: {topic_marks_all[t]:6.0f}")

print("\n--- Top 15 Most Repeated Questions ---")
for i, q in enumerate(unique_list[:15], 1):
    print(f"  {i:2d}. [{q['count']:2d}x] ({q['topic']}) {q['text'][:110]}...")
