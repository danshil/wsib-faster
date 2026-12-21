#!/usr/bin/env python3
"""Build anonymized, offline test fixtures from portal pages saved as MHTML.

Usage:
    python3 scripts/build-portal-fixtures.py <dir-with-mhtml> test/fixtures/portal \
        --map scripts/fixture-replacements.local.json

The replacement map holds the REAL values to remove (your name, address, WSIB
IDs, form IDs, ...) and so is git-ignored. Format:

    {
      "replace":   { "REAL VALUE": "FAKE VALUE", ... },
      "forbidden": [ "regex that must not appear in the output", ... ]
    }

The script:
  * extracts the eProvider Reporting iframe (or the outer page for the
    disclaimer) from each capture,
  * inlines/localizes stylesheets and small images and drops scripts, fonts and
    other external resources, so pages open offline and never call the portal,
  * applies the replacements, then fails if any "forbidden" pattern is still
    present anywhere in the output. Both ignore case.

Patient fields should already be empty in the capture: save pages before
entering any patient data, and redact search results (as was done here).
Always review the output before committing it.
"""
import argparse, email, json, os, re, sys, html as H
from email import policy

ap = argparse.ArgumentParser()
ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("--map", required=True)
args = ap.parse_args()
SRC, OUT = args.src, args.out
cfg = json.load(open(args.map))
REPLACE, FORBIDDEN = cfg["replace"], cfg["forbidden"]

PAGES = [  # (mhtml file suffix, output name, which part: 'frame' or 'outer')
    ("Legal disclaimer _ TELUS Health Provider Portal.mhtml", "00-disclaimer.html", "outer"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal.mhtml", "01-entry.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - Create a new Form.mhtml", "02-select-profile.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - 1.mhtml", "03-form-search.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - 2.mhtml", "04-form-search-results.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - 3.mhtml", "05-form-search-results-create.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - Form 1.mhtml", "form8-1-worker-details.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal  - Form 2.mhtml", "form8-2-health-professional.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal  - Form 3.mhtml", "form8-3-clinical.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal  - Form 4.mhtml", "form8-4-treatment-and-rtw.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - Form 5.mhtml", "form8-5-instructions.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - FAF 1.mhtml", "faf-1-worker-details.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - FAF 2.mhtml", "faf-2-health-professional.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - FAF 3.mhtml", "faf-3-treatment-and-rtw.html", "frame"),
    ("Submit a new WSIB form _ TELUS Health Provider Portal - FAF 4.mhtml", "faf-4-instructions.html", "frame"),
]

def scrub(s):
    for real, fake in sorted(REPLACE.items(), key=lambda kv: -len(kv[0])):
        s = re.sub(re.escape(real), fake, s, flags=re.I)
    return s

os.makedirs(f"{OUT}/css", exist_ok=True); os.makedirs(f"{OUT}/img", exist_ok=True)
for fname, outname, which in PAGES:
    msg = email.message_from_binary_file(open(os.path.join(SRC, fname), "rb"), policy=policy.default)
    parts = [p for p in msg.walk() if not p.is_multipart()]
    by_loc = {p.get("Content-Location", ""): p for p in parts}
    htmls = [p for p in parts if p.get_content_type() == "text/html"]
    doc = htmls[0] if which == "outer" else next(p for p in htmls if "hsmportal" in p.get("Content-Location", ""))
    s = doc.get_payload(decode=True).decode("utf-8", "replace")

    def link_sub(m):
        tag, href = m.group(0), H.unescape(m.group(1))
        part = by_loc.get(href)
        if href.startswith("cid:") and part is not None:  # inline captured styles
            return "<style>" + part.get_payload(decode=True).decode("utf-8", "replace") + "</style>"
        if "hsmportal.telushealth.com" in href and href.endswith(".css") and part is not None:
            name = href.rsplit("/", 1)[1]
            open(f"{OUT}/css/{name}", "wb").write(part.get_payload(decode=True))
            return tag.replace(m.group(1), f"css/{name}")
        return ""  # drop fonts / other external stylesheets (keeps fixtures offline)
    s = re.sub(r'<link[^>]*href="([^"]+)"[^>]*>', link_sub, s)

    def img_sub(m):
        src = H.unescape(m.group(1)); part = by_loc.get(src)
        if part is not None and "hsmportal" in src and len(part.get_payload(decode=True)) < 20000:
            name = src.rsplit("/", 1)[1]
            open(f"{OUT}/img/{name}", "wb").write(part.get_payload(decode=True))
            return m.group(0).replace(m.group(1), f"img/{name}")
        return m.group(0).replace(m.group(1), "")
    s = re.sub(r'<img[^>]*?src="([^"]*)"', img_sub, s)
    s = re.sub(r'<iframe[^>]*src="cid:[^"]*"', lambda m: re.sub(r'src="[^"]*"', 'src="about:blank"', m.group(0)), s)
    s = re.sub(r'(?s)<script\b.*?</script>', "", s)
    s = scrub(s)
    open(f"{OUT}/{outname}", "w", encoding="utf-8").write(s)

for f in os.listdir(f"{OUT}/css"):
    p = f"{OUT}/css/{f}"; text = open(p, encoding="utf-8", errors="replace").read(); open(p, "w", encoding="utf-8").write(scrub(text))

# verify
bad = []
for root, _, files in os.walk(OUT):
    for f in files:
        data = open(os.path.join(root, f), "rb").read().decode("utf-8", "replace")
        for pat in FORBIDDEN:
            if re.search(pat, data, re.I): bad.append((f, pat))
if bad:
    print("FORBIDDEN VALUES STILL PRESENT:", bad); sys.exit(1)
print(f"OK: wrote {OUT}; no forbidden values found")
