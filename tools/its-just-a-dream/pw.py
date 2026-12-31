# Starts a small web server on the game folder and opens a browser that draws without a graphics card.
import sys,time,threading,http.server,functools,os
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
def serve(d=os.environ.get('GAME',os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','games','its-just-a-dream')),port=8123):
    h=http.server.ThreadingHTTPServer(('127.0.0.1',port),functools.partial(H,directory=d)); threading.Thread(target=h.serve_forever,daemon=True).start()
def browser(p): return p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required'])
