import json
import os
import re
from collections import Counter
from html import unescape

CDN_BASE = "https://saram.blr1.cdn.digitaloceanspaces.com"
INPUT_JSON = "/tmp/quizpractice_sub143_ai.json"
OUT_JSON = "/home/agrim/CODES/STUDY/DL-q2/ai/questions_by_module.json"


def clean_plain(html_str):
    if not html_str:
        return ""
    text = re.sub(r"<img[^>]*>", " ", str(html_str))
    text = re.sub(r"<[^>]+>", " ", text)
    text = unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def sanitize_rich_html(html_str):
    if not html_str:
        return ""
    s = str(html_str)
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", "", s, flags=re.I | re.S)

    def fix_img(m):
        tag = m.group(0)
        src_m = re.search(r'src=["\']([^"\']+)["\']', tag, flags=re.I)
        if not src_m:
            return ""
        src = src_m.group(1)
        if not src.startswith("http") and not src.startswith("data:"):
            src = CDN_BASE + (src if src.startswith("/") else "/" + src)
        return f'<img src="{src}" class="inline-eq-img" loading="lazy" alt="equation" />'

    s = re.sub(r"<img[^>]*>", fix_img, s, flags=re.I)
    s = re.sub(
        r"<(?!/?(b|strong|i|em|code|pre|br|p|ul|ol|li|sub|sup|img|table|tr|td|th|thead|tbody)\b)[^>]+>",
        " ",
        s,
        flags=re.I,
    )
    s = re.sub(r"\s+", " ", s).strip()
    return s


def extract_q_content(q):
    rich_parts = []
    plain_parts = []
    qtexts = q.get("question_texts")
    if isinstance(qtexts, list) and qtexts:
        for t in qtexts:
            raw = t.get("text", "") if isinstance(t, dict) else str(t)
            r = sanitize_rich_html(raw)
            p = clean_plain(raw)
            if r:
                rich_parts.append(r)
            if p:
                plain_parts.append(p)
    if not rich_parts:
        for k in [
            "question_text_1",
            "question_text_2",
            "question_text_3",
            "question_text_4",
            "question_text_5",
        ]:
            if q.get(k):
                r = sanitize_rich_html(q[k])
                p = clean_plain(q[k])
                if r:
                    rich_parts.append(r)
                if p:
                    plain_parts.append(p)
    return "<br/>".join(rich_parts).strip(), " ".join(plain_parts).strip()


def extract_q_images(q):
    urls = []
    for u in q.get("question_image_url") or []:
        if isinstance(u, str) and u.strip():
            urls.append(
                u if u.startswith("http") else CDN_BASE + (u if u.startswith("/") else "/" + u)
            )
    if not urls:
        for i in range(1, 11):
            u = q.get(f"question_image_{i}")
            if isinstance(u, str) and u.strip():
                urls.append(
                    u
                    if u.startswith("http")
                    else CDN_BASE + (u if u.startswith("/") else "/question_images/" + u)
                )
    return list(dict.fromkeys(urls))


AI_MODULE_RULES = [
    (
        "mod-4",
        [
            r"\bstrips\b",
            r"\bgoal stack\b",
            r"\bgsp\b",
            r"\bpartial[- ]order\b",
            r"\bplan space\b",
            r"\bpsp\b",
            r"\bsussman\b",
            r"\bcausal link\b",
            r"\bclobber",
            r"\bpromotion\b",
            r"\bdemotion\b",
            r"\bmeans[- ]ends\b",
            r"\bgraphplan\b",
            r"\bmutex\b",
            r"\bplanning graph\b",
            r"\bno-op\b",
            r"\bblocks world\b",
            r"\bunstack\b",
            r"\bontable\b",
            r"\barmempty\b",
            r"\bprecondition\b",
            r"\bdelete list\b",
            r"\badd list\b",
            r"\bplanning\b",
            r"\bstack\(",
            r"\bpickup\(",
            r"\bputdown\(",
            r"\baction\b",
        ],
    ),
    (
        "mod-3",
        [
            r"\bminimax\b",
            r"\bmini-max\b",
            r"\balpha[- ]beta\b",
            r"\bbeta[- ]cut",
            r"\balpha[- ]cut",
            r"\bcutoff\b",
            r"\bcut-off\b",
            r"\bsss\*",
            r"\bhorizon\b",
            r"\bquiescence\b",
            r"\bexpectiminimax\b",
            r"\bgame tree\b",
            r"\bmax node\b",
            r"\bmin node\b",
            r"\bmax player\b",
            r"\bmin player\b",
            r"\bbest strategy\b",
            r"\bgames\b",
            r"\bply\b",
            r"\badversarial\b",
            r"\bstatic evaluation\b",
            r"\bpruned\b",
        ],
    ),
    (
        "mod-2",
        [
            r"\ba\*",
            r"\bweighted a",
            r"\bwa\*",
            r"\badmissib",
            r"\bconsisten",
            r"\bmonotone\b",
            r"\bdominat",
            r"\bmore informed\b",
            r"\bre-?open",
            r"\bf\s*\(\s*n\s*\)",
            r"\bf-value",
            r"\bh\*\(",
            r"\boverestimat",
            r"\bunderestimat",
            r"\bida\*",
            r"\brbfs\b",
            r"\bsma\*",
            r"\bfrontier\b",
            r"\bsmgs\b",
            r"\bbeam\b",
            r"\bheuristic\b",
            r"\bh\s*\(\s*[a-z]\s*\)",
        ],
    ),
    (
        "mod-1",
        [
            r"\bbranch[- ]and[- ]bound\b",
            r"\bbranch & bound\b",
            r"\bbnb\b",
            r"\bbritish museum\b",
            r"\brefinement",
            r"\blower bound\b",
            r"\bsubtour\b",
            r"\bexcluded edge",
            r"\bincluded edge",
            r"\btsp\b",
            r"\btraveling salesman\b",
            r"\btravelling salesman\b",
            r"\btour\b",
            r"\buniform cost\b",
            r"\bdijkstra\b",
            r"\boptimal\b",
        ],
    ),
    (
        "mod-5",
        [
            r"\bbreadth first\b",
            r"\bdepth first\b",
            r"\bbest first\b",
            r"\bhill climbing\b",
            r"\bmovegen\b",
            r"\bgoaltest\b",
            r"\bstate space\b",
            r"\bopen\b",
            r"\bclosed\b",
            r"\bsearch\b",
        ],
    ),
]


def classify_module(plain_text, opts_plain, parent_plain):
    combined = f"{plain_text} {opts_plain} {parent_plain}".lower()
    scores = {}
    for mod, pats in AI_MODULE_RULES:
        s = sum(1 for p in pats if re.search(p, combined))
        if s > 0:
            scores[mod] = s
    if not scores:
        return "mod-5"
    return max(scores.items(), key=lambda x: x[1])[0]


def main():
    with open(INPUT_JSON, "r", encoding="utf-8") as f:
        data = json.load(f)

    unique_bank = {}
    logistics_skipped = 0

    for p in data.get("papers", []):
        qp = p.get("question_paper") or {}
        qs = qp.get("questions") or []
        bundle_name = p.get("bundle_name", "")

        parents = {}
        for q in qs:
            if q.get("question_type") == "COMPREHENSION":
                prich, pplain = extract_q_content(q)
                pimgs = extract_q_images(q)
                parents[q.get("id")] = {
                    "html": prich,
                    "plain": pplain,
                    "images": pimgs,
                }

        for q in qs:
            qt = q.get("question_type", "MCQ")
            if qt == "COMPREHENSION":
                continue

            qhtml, qplain = extract_q_content(q)
            opts_raw = q.get("options") or []
            opts_plain = " ".join(clean_plain(o.get("option_text")) for o in opts_raw)

            mark = float(q.get("total_mark") or 0)
            check_txt = f"{qplain} {opts_plain}".upper()
            if (
                mark == 0
                or "ARE YOU SURE YOU HAVE TO WRITE EXAM" in check_txt
                or "GRAPH SHEETS WERE PROVIDED" in check_txt
            ):
                logistics_skipped += 1
                continue

            qimgs = extract_q_images(q)

            parent_html = ""
            parent_plain = ""
            parent_images = []
            pid = q.get("parent_question_id")
            if pid and pid in parents:
                parent_html = parents[pid]["html"]
                parent_plain = parents[pid]["plain"]
                parent_images = parents[pid]["images"]
            elif isinstance(q.get("parent_question"), dict):
                pq = q["parent_question"]
                parent_html, parent_plain = extract_q_content(pq)
                parent_images = extract_q_images(pq)

            opts = []
            for o in opts_raw:
                o_html = sanitize_rich_html(o.get("option_text") or "")
                o_img = o.get("option_image_url") or o.get("option_image") or ""
                if o_img and not str(o_img).startswith("http"):
                    o_img = CDN_BASE + (
                        str(o_img)
                        if str(o_img).startswith("/")
                        else "/question_images/" + str(o_img)
                    )
                opts.append(
                    {
                        "html": o_html,
                        "image": o_img if o_img else None,
                        "is_correct": bool(o.get("is_correct")),
                    }
                )

            dedup_key = q.get("hash") or f"{qt}:{qplain[:120]}:{parent_plain[:80]}"
            if dedup_key in unique_bank:
                unique_bank[dedup_key]["count"] += 1
                if bundle_name and bundle_name not in unique_bank[dedup_key]["bundles"]:
                    unique_bank[dedup_key]["bundles"].append(bundle_name)
                continue

            mod = classify_module(qplain, opts_plain, parent_plain)
            unique_bank[dedup_key] = {
                "id": q.get("id"),
                "module": mod,
                "qtype": qt,
                "mark": mark,
                "count": 1,
                "bundles": [bundle_name] if bundle_name else [],
                "html": qhtml,
                "images": qimgs,
                "parent_html": parent_html,
                "parent_images": parent_images,
                "options": opts,
                "val_start": q.get("value_start"),
                "val_end": q.get("value_end"),
                "response_type": q.get("response_type"),
                "answer_type": q.get("answer_type"),
            }

    by_mod = {f"mod-{i}": [] for i in range(1, 6)}
    for item in unique_bank.values():
        by_mod[item["module"]].append(item)

    for m in by_mod:
        by_mod[m].sort(key=lambda x: (-x["count"], -x["mark"]))

    os.makedirs(os.path.dirname(OUT_JSON), exist_ok=True)
    with open(OUT_JSON, "w", encoding="utf-8") as f:
        json.dump(by_mod, f, ensure_ascii=False)

    print(f"Logistics skipped: {logistics_skipped}")
    print(f"Total unique questions: {len(unique_bank)}")
    qt_counts = Counter(x["qtype"] for x in unique_bank.values())
    print("By qtype:", dict(qt_counts))
    for m, lst in by_mod.items():
        print(f"  {m}: {len(lst)} unique")


if __name__ == "__main__":
    main()
