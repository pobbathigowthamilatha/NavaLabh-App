import json
import urllib.request
import urllib.parse
import time
import os

def translate_text(text, target_lang):
    if target_lang == 'en': return text
    url = f"https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl={target_lang}&dt=t&q={urllib.parse.quote(text)}"
    max_retries = 3
    for _ in range(max_retries):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=5) as response:
                res = json.loads(response.read().decode())
                return ''.join([x[0] for x in res[0]])
        except Exception as e:
            time.sleep(1)
    return text

file_path = 'schemes.json'
with open(file_path, 'r', encoding='utf-8') as f:
    data = json.load(f)

# Update languages array exactly as requested
data['languages'] = [
    {"code": "en", "name": "English", "nativeName": "English"},
    {"code": "hi", "name": "Hindi", "nativeName": "हिन्दी"},
    {"code": "te", "name": "Telugu", "nativeName": "తెలుగు"},
    {"code": "ta", "name": "Tamil", "nativeName": "தமிழ்"},
    {"code": "kn", "name": "Kannada", "nativeName": "ಕನ್ನಡ"},
    {"code": "ml", "name": "Malayalam", "nativeName": "മലയാളം"},
    {"code": "bn", "name": "Bengali", "nativeName": "বাংলা"},
    {"code": "mr", "name": "Marathi", "nativeName": "मराठी"}
]

# Ensure new alert keys are in 'en'
en_ui = data['translations']['en']
if 'alertDataFail' not in en_ui:
    en_ui['alertDataFail'] = "Failed to load app data. Please try again later."
if 'alertTtsFail' not in en_ui:
    en_ui['alertTtsFail'] = "Text-to-speech is not supported in this browser."

langs = ['hi', 'te', 'ta', 'kn', 'ml', 'bn', 'mr']

# Retranslate UI if needed
for lang in langs:
    if lang not in data['translations']:
        data['translations'][lang] = {}
        
    for k, v in en_ui.items():
        if isinstance(v, str) and k not in data['translations'][lang]:
            print(f"Translating UI string to {lang}...")
            data['translations'][lang][k] = translate_text(v, lang)
            time.sleep(0.3)
        elif isinstance(v, dict):
            if k not in data['translations'][lang]:
                data['translations'][lang][k] = {}
            for ck, cv in v.items():
                if ck not in data['translations'][lang][k]:
                    data['translations'][lang][k][ck] = translate_text(cv, lang)
                    time.sleep(0.3)

# Translate Schemes
for s in data['schemes']:
    en_content = s['content']['en']
    for lang in langs:
        if lang not in s['content']:
            s['content'][lang] = {}
        for k, v in en_content.items():
            if k not in s['content'][lang]:
                print(f"Translating Scheme {s['id']} to {lang}...")
                s['content'][lang][k] = translate_text(v, lang)
                time.sleep(0.3)

# write temp and then swap to avoid corruption
with open('schemes_new.json', 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=2)
os.replace('schemes_new.json', file_path)

print("Translations generated successfully.")
