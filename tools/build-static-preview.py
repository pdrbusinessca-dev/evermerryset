"""
Static preview of the EverMerry site for sharing as a Claude artifact.

Builds with EM_PREVIEW=1 (plain image files, output in .next-preview), serves
it on PORT, saves every page as <path>/index.html, copies the built assets to
next-assets/ (the artifact host reserves names starting with "_"), rewrites all
paths to be relative (the artifact is not served at the origin root), and makes
internal links plain file links. Nothing here touches the real build.

Usage: python3 tools/build-static-preview.py OUT_DIR
The preview has no server: checkout and other server actions do not work.
"""
import json, os, pathlib, re, shutil, subprocess, sys, time, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = pathlib.Path(sys.argv[1]).resolve()
PORT = 3200
ROUTES = ["/", "/faq", "/delivery", "/contact", "/cart"] + [f"/policies/{p}" for p in
          ["privacy", "terms", "returns", "shipping", "cancellation", "cookies", "purchase-terms"]]
SEARCH = ('<meta name="claude:search" content="Preview of the EverMerry Canada storefront: a Christmas tree shop page with a '
          'torn-banner intro, a product gallery, two tree sizes, optional decoration add-ons, a postal code delivery check and a '
          'cart. Looks like a premium seasonal e-commerce landing page.">')

def page_file(route): return "index.html" if route == "/" else route.strip("/") + "/index.html"
PAGES = {r.strip("/"): page_file(r) for r in ROUTES}

env = {**os.environ, "EM_PREVIEW": "1"}
subprocess.run(["npx", "next", "build"], cwd=ROOT, env=env, check=True, stdout=subprocess.DEVNULL)
subprocess.run(["fuser", "-k", f"{PORT}/tcp"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
server = subprocess.Popen(["npx", "next", "start", "-p", str(PORT)], cwd=ROOT, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(60):
        try:
            urllib.request.urlopen(f"http://localhost:{PORT}/"); break
        except Exception:
            time.sleep(0.5)
    if OUT.exists():
        for child in OUT.iterdir():  # clear the output folder's contents, not the folder
            shutil.rmtree(child) if child.is_dir() else child.unlink()
    OUT.mkdir(parents=True, exist_ok=True)
    html = {r: urllib.request.urlopen(f"http://localhost:{PORT}{r}").read().decode() for r in ROUTES}
finally:
    server.terminate()

# Built assets, without the unused manifests whose names start with "_".
shutil.copytree(ROOT / ".next-preview/static", OUT / "next-assets/static")
for f in sorted((OUT / "next-assets/static").rglob("_*"), key=lambda x: -len(x.parts)):
    if f.exists():
        shutil.rmtree(f) if f.is_dir() else f.unlink()
chunks = list((OUT / "next-assets/static").rglob("*.js")) + list((OUT / "next-assets/static").rglob("*.css"))
code = "".join(c.read_text(errors="ignore") for c in chunks)

# Every public file the pages or code reference.
for ref in sorted(set(re.findall(r"/(?:images|videos)/[A-Za-z0-9_./-]+\.(?:png|webp|jpg|jpeg|svg|mp4)", "".join(html.values()) + code))):
    src = ROOT / "public" / ref.lstrip("/")
    if src.exists():
        dst = OUT / ref.lstrip("/"); dst.parent.mkdir(parents=True, exist_ok=True); shutil.copy(src, dst)
shutil.copy(ROOT / "src/app/favicon.ico", OUT / "favicon.ico")

# Code: chunk base and hard-coded links resolve from the page's own folder (self.__EM_BASE).
def link_expr(m):
    path, frag = m.group(1), m.group(2) or ""
    key = path.strip("/")
    if key == "" and frag:
        return f'href:(self.__EM_BASE?self.__EM_BASE+"index.html{frag}":"{frag}")'
    return f'href:self.__EM_BASE+"{PAGES[key]}{frag}"' if key in PAGES else m.group(0)
for c in chunks:
    s = c.read_text(errors="ignore")
    t = s.replace("/_next/", "/next-assets/")
    t = t.replace('src:"/images/', 'src:self.__EM_BASE+"images/')
    t = re.sub(r'(?<=[:,\[(])"/videos/', 'self.__EM_BASE+"videos/', t)
    if "TURBOPACK_CHUNK_BASE_PATH" in t:
        t = t.replace('"/next-assets/"', 'self.__EM_BASE+"next-assets/"')
    t = re.sub(r'href:"(/[a-z\-/]*)(#[a-z\-]+)?"', link_expr, t)
    if t != s:
        c.write_text(t)

# Pages: relative asset paths, file links, and a small boot script.
for route, s in html.items():
    file = page_file(route); depth = file.count("/"); P = "../" * depth
    s = s.replace("/_next/", "/next-assets/")
    s = re.sub(r'(["\'(,\s]|\\")/(next-assets|images|videos)/', lambda m: m.group(1) + P + m.group(2) + "/", s)
    s = re.sub(r'href="/favicon\.ico[^"]*"', f'href="{P}favicon.ico"', s)
    def link(m):
        key, frag = m.group(1).strip("/"), m.group(2) or ""
        if key not in PAGES: return m.group(0)
        if key == "" and depth == 0: return f'href="{frag or "#"}"'
        return f'href="{P}{PAGES[key]}{frag}"'
    s = re.sub(r'href="(/[a-z\-/]*)(#[A-Za-z0-9\-]+)?"', link, s)
    # Plain browser navigation for links: there is no server for app-router navigation.
    boot = ('<script>self.__EM_BASE=%s;var TURBOPACK_CHUNK_BASE_PATH=%s;'
            'addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");'
            'if(!a)return;var h=a.getAttribute("href");if(!h||/^[a-z]+:/i.test(h)||a.target)return;'
            'e.stopPropagation();},true);</script>') % (json.dumps(P), json.dumps(P + "next-assets/"))
    s = s.replace("<head>", "<head>" + boot, 1)
    if route == "/":
        s = s.replace("</title>", "</title>" + SEARCH, 1)
    left = re.findall(r'(?:"|\\")/(?:next-assets|images|videos|_next)/', s)
    if left:
        sys.exit(f"{file}: {len(left)} absolute asset paths left")
    out = OUT / file; out.parent.mkdir(parents=True, exist_ok=True); out.write_text(s)

files = sorted((str(p.relative_to(OUT)) for p in OUT.rglob("*") if p.is_file()), key=lambda a: (a != "index.html", a))
print(json.dumps([{"as": a, "path": str(OUT / a)} for a in files]))
