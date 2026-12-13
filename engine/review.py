"""The user's approval stops: a local page where they read, watch, leave notes and approve.

usage: python engine/review.py script|stills|video reels/<slug> [--format 9:16] [--port N] [--no-open]

The command opens the page and WAITS. It ends when the user presses "Approve" (exit 0) or
"Send notes" (exit 2, notes printed). The answer is kept in reels/<slug>/approvals.json.

An approval belongs to the exact files that were shown. Change them and it no longer counts:
  script  -> script.txt            voice.py refuses without it
  stills  -> script.txt + reel.js  render.mjs refuses a video without it
  video   -> out/reel.mp4          the record that the user watched this file

Standard library only. Listens on 127.0.0.1. There is no command that approves: only the page does.
"""
import hashlib, json, os, re, sys, threading, webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

VIDEO = os.path.join("out", "reel.mp4")  # --format 9:16 switches to reel-9x16.mp4
FILES = {"script": ["script.txt"], "stills": ["script.txt", "reel.js"], "video": [VIDEO]}


def digest(reel, stage):
    """sha256 of the files a stage approves (render.mjs computes the same for "stills")"""
    h = hashlib.sha256()
    for name in FILES[stage]:
        with open(os.path.join(reel, name), "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
    return h.hexdigest()


def load(reel):
    p = os.path.join(reel, "approvals.json")
    return json.load(open(p, encoding="utf-8")) if os.path.exists(p) else {}


def approved(reel, stage):
    a = load(reel).get(stage, {})
    return bool(a.get("approved")) and a.get("sha") == digest(reel, stage)


def save(reel, stage, ok, notes, sha):
    data = load(reel)
    data[stage] = {"approved": ok, "sha": sha, "notes": notes}
    with open(os.path.join(reel, "approvals.json"), "w", encoding="utf-8") as f:
        json.dump(data, f, indent=1, ensure_ascii=False)


def sentences(reel):
    from clarity import read_script
    return read_script(os.path.join(reel, "script.txt"))[1]


def header(reel):
    """what the script page shows above the sentences: takeaway, term, facts the user still has to confirm"""
    from clarity import read_script
    head = read_script(os.path.join(reel, "script.txt"))[0]
    lines = [f"{k.upper()}: {head[k]}" for k in ("takeaway", "term") if k in head]
    facts = os.path.join(reel, "facts.md")
    if os.path.exists(facts):
        lines += ["CONFIRM: " + l.strip(" |\n") for l in open(facts, encoding="utf-8") if "user must confirm" in l.lower()]
    return lines


def images(reel):
    out = os.path.join(reel, "out")
    if not os.path.isdir(out):
        return []
    # pictures older than the script or the scenes show something else: never offer them for approval
    newest = max(os.path.getmtime(os.path.join(reel, n)) for n in FILES["stills"])
    sheets = sorted(os.path.join(out, n) for n in os.listdir(out) if re.fullmatch(r"sheet(-9x16)?-\d+\.jpg", n))
    stills = []
    for d in ("stills", "stills-9x16"):
        p = os.path.join(out, d)
        if os.path.isdir(p):
            stills += sorted(os.path.join(p, n) for n in os.listdir(p) if n.endswith(".png"))
    return [p for p in stills + sheets if os.path.getmtime(p) >= newest]


def markers(reel):
    """start time of every script sentence, when the voice exists"""
    p = os.path.join(reel, "words.json")
    if not os.path.exists(p):
        return []
    words = json.load(open(p, encoding="utf-8"))
    out, k = [], 0
    for s in sentences(reel):
        if k >= len(words):
            break
        out.append({"t": words[k]["t0"], "label": s})
        k += len(s.split())
    return out


PAGE = """<!doctype html><meta charset=utf-8><title>Reel review</title>
<style>
body{font:15px system-ui;margin:0 auto;padding:16px;max-width:900px;background:#111;color:#eee}
video{width:100%;max-height:60vh;background:#000} img{width:100%;margin:6px 0}
button{font:inherit;padding:6px 12px;margin:2px;cursor:pointer} li{margin:4px 0} a{color:#8cf;cursor:pointer}
input{font:inherit;padding:6px;width:70%} pre{white-space:pre-wrap;color:#bbb} .s{cursor:pointer} .s:hover{color:#8cf}
</style>
<h2 id=title></h2><div id=main></div>
<p><button id=ok>Approve</button><button id=send>Send notes</button> <b id=status></b></p>
<script>
const S=__DATA__, $=id=>document.getElementById(id);
const el=(tag,props={},...kids)=>{const e=Object.assign(document.createElement(tag),props);e.append(...kids);return e};
const notes=[], list=el('ul'), main=$('main');
let where='general', video=null;
const input=el('input',{placeholder:'note, then Enter'}), at=el('span',{textContent:' on: general '});
const draw=()=>list.replaceChildren(...notes.map((n,i)=>el('li',{},n.at+' - '+n.text+' ',
  el('button',{textContent:'x',onclick:()=>{notes.splice(i,1);draw()}}))));
input.onkeydown=e=>{if(e.key!=='Enter'||!input.value.trim())return;
  notes.push({at:video?video.currentTime.toFixed(1)+' s':where,text:input.value.trim()});input.value='';draw()};
const pick=w=>{where=w;at.textContent=' on: '+w+' ';input.focus()};
$('title').textContent=S.stage+' review';
if(S.stage==='script'){
  for(const h of S.header) main.append(el('p',{textContent:h}));
  for(const [i,s] of S.sentences.entries()) main.append(el('p',{className:'s',textContent:(i+1)+'. '+s,onclick:()=>pick('sentence '+(i+1))}));
  main.append(el('pre',{textContent:S.checks}));
}
if(S.stage==='stills') for(let i=0;i<S.images.length;i++) main.append(el('p',{className:'s',textContent:S.images[i],onclick:()=>pick(S.images[i])}),el('img',{src:'/img/'+i}));
if(S.stage==='video'){
  video=el('video',{src:'/video',controls:true}); main.append(video);
  for(const [i,m] of S.markers.entries()) main.append(el('button',{textContent:(i+1),title:m.label,onclick:()=>{video.currentTime=m.t}}));
  at.textContent=' note is saved at the current time ';
}
main.append(el('p',{},input,at),list);
async function send(approved){
  if(!approved&&!notes.length){$('status').textContent='Add a note first';return}
  if(approved&&notes.length&&!confirm('Approve and drop your notes?'))return;
  const r=await fetch('/answer',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({approved,notes:approved?[]:notes})});
  $('status').textContent=r.ok?(approved?'Approved. You can close this page.':'Notes sent. You can close this page.'):'Failed';
  if(r.ok)$('ok').disabled=$('send').disabled=true;
}
$('ok').onclick=()=>send(true); $('send').onclick=()=>send(false);
</script>
"""


def data_for(reel, stage):
    d = {"stage": stage, "sentences": [], "checks": "", "images": [], "markers": [], "header": []}
    if stage == "script":
        from clarity import hook_lines
        d["header"] = header(reel)
        d["sentences"] = sentences(reel)
        d["checks"] = "\n".join(f"{lv:5} {msg}" for lv, msg in hook_lines(reel))
    elif stage == "stills":
        d["images"] = [os.path.relpath(p, reel).replace(os.sep, "/") for p in images(reel)]
    else:
        d["markers"] = markers(reel)
    return d


def serve(reel, stage, port=0, open_page=True):
    sha = digest(reel, stage)  # what the user is about to see
    result = {}
    pics = images(reel) if stage == "stills" else []
    page = PAGE.replace("__DATA__", json.dumps(data_for(reel, stage)).replace("<", "\\u003c")).encode()

    class Handler(BaseHTTPRequestHandler):
        def local(self):
            # exact host and port: another website cannot reach this through DNS rebinding
            return self.headers.get("Host") == f"127.0.0.1:{self.server.server_address[1]}"

        def reply(self, code, body=b"", ctype="text/plain"):
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def media(self, path, ctype):
            # Range support, without it the browser cannot seek in the video
            size = os.path.getsize(path)
            m = re.match(r"bytes=(\d*)-(\d*)", self.headers.get("Range", ""))
            a, b = 0, size - 1
            if m and (m[1] or m[2]):
                if m[1]:
                    a, b = int(m[1]), min(int(m[2] or size - 1), size - 1)
                else:
                    a = max(0, size - int(m[2]))
            if a > b:
                return self.reply(416)
            self.send_response(206 if m else 200)
            self.send_header("Content-Type", ctype)
            self.send_header("Accept-Ranges", "bytes")
            self.send_header("Content-Length", str(b - a + 1))
            if m:
                self.send_header("Content-Range", f"bytes {a}-{b}/{size}")
            self.end_headers()
            with open(path, "rb") as f:
                f.seek(a)
                left = b - a + 1
                while left:
                    chunk = f.read(min(left, 1 << 16))
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    left -= len(chunk)

        def do_GET(self):
            if not self.local():
                return self.reply(403)
            try:
                if self.path == "/":
                    return self.reply(200, page, "text/html; charset=utf-8")
                if self.path == "/video" and stage == "video":
                    return self.media(os.path.join(reel, FILES["video"][0]), "video/mp4")
                m = re.fullmatch(r"/img/(\d+)", self.path)
                if m and int(m[1]) < len(pics):
                    p = pics[int(m[1])]
                    return self.media(p, "image/png" if p.endswith(".png") else "image/jpeg")
                self.reply(404)
            except (BrokenPipeError, ConnectionError):
                pass

        def do_POST(self):
            # JSON content type only: another website cannot send it without a preflight, which is refused
            if not self.local() or self.path != "/answer" or self.headers.get("Content-Type") != "application/json":
                return self.reply(403)
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            if digest(reel, stage) != sha:
                return self.reply(409)  # the files changed while the page was open
            result.update(ok=body["approved"] is True, notes=body.get("notes", []))
            save(reel, stage, result["ok"], result["notes"], sha)
            self.reply(200, b"ok")
            threading.Thread(target=self.server.shutdown).start()

        def log_message(self, *args):
            pass

    server = ThreadingHTTPServer(("127.0.0.1", port), Handler)
    url = f"http://127.0.0.1:{server.server_address[1]}/"
    print(f"{stage} review: {url}\nwaiting for the user to press Approve or Send notes ...", flush=True)
    if open_page:
        webbrowser.open(url)
    server.serve_forever()
    server.server_close()
    return result


def main():
    args = sys.argv[1:]
    if len(args) < 2 or args[0] not in FILES:
        sys.exit(__doc__)
    stage, reel = args[0], os.path.abspath(args[1])
    if "--format" in args and args[args.index("--format") + 1] == "9:16":
        FILES["video"][0] = os.path.join("out", "reel-9x16.mp4")
    missing = [n for n in FILES[stage] if not os.path.exists(os.path.join(reel, n))]
    if missing:
        sys.exit(f"nothing to review: {', '.join(missing)} is missing in {reel}")
    if stage == "stills" and not images(reel):
        sys.exit("nothing to review: render stills or a contact sheet again (--stills / --sheet). Older pictures do not count")
    port = int(args[args.index("--port") + 1]) if "--port" in args else 0
    r = serve(reel, stage, port, "--no-open" not in args)
    if r.get("ok"):
        print(f"APPROVED: {stage}")
        return
    print(f"NOT APPROVED: {stage}. The user's notes:")
    for n in r.get("notes", []):
        print(f"- [{n['at']}] {n['text']}")
    sys.exit(2)


if __name__ == "__main__":
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    main()
