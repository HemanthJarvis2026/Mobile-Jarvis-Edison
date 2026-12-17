import json, os, urllib.parse, urllib.request

# Edit these
KEYWORDS = ["developer", "engineer"]     # matched against the job title
LOCATIONS = ["hyderabad", "india"]       # use [""] for any location
GREENHOUSE = ["gitlab"]                  # from boards.greenhouse.io/NAME
LEVER = []                               # from jobs.lever.co/NAME

TOKEN = os.environ["TELEGRAM_TOKEN"]
CHAT_ID = os.environ["TELEGRAM_CHAT_ID"]

def get(url, data=None):
    with urllib.request.urlopen(url, data=data, timeout=20) as r:
        return json.load(r)

def jobs():
    for c in GREENHOUSE:
        try:
            for j in get(f"https://boards-api.greenhouse.io/v1/boards/{c}/jobs")["jobs"]:
                yield f"g-{j['id']}", c, j["title"], j["location"]["name"], j["absolute_url"]
        except Exception as e:
            print("Skipped", c, e)
    for c in LEVER:
        try:
            for j in get(f"https://api.lever.co/v0/postings/{c}?mode=json"):
                yield f"l-{j['id']}", c, j["text"], j.get("categories", {}).get("location", ""), j["hostedUrl"]
        except Exception as e:
            print("Skipped", c, e)

def send(text):
    body = urllib.parse.urlencode({"chat_id": CHAT_ID, "text": text}).encode()
    get(f"https://api.telegram.org/bot{TOKEN}/sendMessage", body)

try:
    with open("seen.json") as f:
        seen = set(json.load(f))
except FileNotFoundError:
    seen = set()
    send("Jarvis job alerts are on, Boss.")

sent = 0
for job_id, company, title, place, url in jobs():
    if job_id in seen or sent >= 10:
        continue
    if any(k in title.lower() for k in KEYWORDS) and any(l in place.lower() for l in LOCATIONS):
        send(f"New job: {title}\n{company} | {place}\n{url}")
        seen.add(job_id)
        sent += 1

with open("seen.json", "w") as f:
    json.dump(sorted(seen), f)
print("Sent", sent)
