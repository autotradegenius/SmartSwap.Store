import os
import re

root = os.getcwd()
files = []
for parent, _, filenames in os.walk(root):
    for name in filenames:
        if name.endswith('.html'):
            files.append(os.path.join(parent, name))

added = []
for path in files:
    try:
        with open(path, 'r', encoding='utf-8', errors='ignore') as f:
            text = f.read()
    except Exception:
        continue

    if 'js/firebase-data.js' not in text:
        continue
    if 'firebase-firestore-compat.js' in text:
        continue

    # insert the compatibility script just before the shared data layer script tag
    pattern = r'<script\s+src="([^"]*firebase-data\.js[^"]*)"></script>'
    replacement = '<script src="https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore-compat.js"></script>\n<script src="\\1"></script>'
    new_text, count = re.subn(pattern, replacement, text, count=1)

    if count:
        with open(path, 'w', encoding='utf-8') as f:
            f.write(new_text)
        added.append(path)

print(f'HTML files updated: {len(added)}')
for p in added:
    print(p)
