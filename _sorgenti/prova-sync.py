"""Prova della sincronizzazione di sero con un Dropbox finto e più dispositivi. Uso: python3 _sorgenti/prova-sync.py [cartella immagini]"""
import functools, http.server, json, os, sys, threading
from urllib.parse import parse_qs, urlparse
from playwright.sync_api import sync_playwright
QUI = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
IMG = sys.argv[1] if len(sys.argv) > 1 else None
CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "*", "Access-Control-Expose-Headers": "Dropbox-API-Result"}

class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

class Dropbox:
    def __init__(self): self.file, self.rev, self.n, self.guasto, self.revocato, self.durante = None, 0, [], None, False, None
    def __call__(self, route):
        rq = route.request; u = urlparse(rq.url)
        if u.hostname == "www.dropbox.com":
            q = {k: v[0] for k, v in parse_qs(u.query).items()}
            assert q["client_id"] == "1fzjk26ycubjxj4" and q["code_challenge_method"] == "S256" and q["token_access_type"] == "offline", q
            return route.fulfill(status=302, headers={"Location": q["redirect_uri"] + "?code=C&state=" + q["state"]})
        if rq.method == "OPTIONS": return route.fulfill(status=200, headers=CORS)
        out = lambda s, o, h={}: route.fulfill(status=s, headers={**CORS, **h}, content_type="application/json", body=o if isinstance(o, str) else json.dumps(o))
        k = u.path.split("/")[-1]; self.n.append(k)
        if k == "token": return out(400, {"error": "invalid_grant"}) if self.revocato else out(200, {"access_token": "A", "refresh_token": "R", "expires_in": 14400})
        if k == "revoke": return out(200, "null")
        if self.revocato: return out(401, {"error_summary": "expired_access_token/"})
        if self.guasto: return out(self.guasto, {"error_summary": "guasto"})
        arg = json.loads(rq.headers["dropbox-api-arg"])
        if k == "download":
            r = out(409, {"error_summary": "path/not_found/"}) if self.file is None else out(200, self.file, {"Dropbox-API-Result": json.dumps({"rev": "r%d" % self.rev})})
            if self.durante: f, self.durante = self.durante, None; f()
            return r
        m = arg["mode"]; ok = m[".tag"] == "add" and self.file is None or m[".tag"] == "update" and m["update"] == "r%d" % self.rev
        if not ok: return out(409, {"error_summary": "path/conflict/file/"})
        self.file = rq.post_data; self.rev += 1; return out(200, {"rev": "r%d" % self.rev})
    @property
    def stato(self): return json.loads(self.file)

def lista(id, nome, at=1000, cose=(("T-shirt", 3),), tara="2", limite="10"):
    return {"schemaVersion": 2, "id": id, "nome": nome, "tripName": nome, "emoji": "x", "presetKey": "urban", "changes": 3, "items": [{"id": id + k, "key": k, "custom": False, "cat": "vestiti", "vol": 1, "kg": .2, "qty": q, "detail": "", "packed": False} for k, q in cose],
            "bags": [{"id": "b" + id, "k": "cabina", "L": "55", "P": "40", "H": "20", "tara": tara, "limit": limite}], "todos": [], "worn": [], "updatedAt": at}

def main():
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quieto, directory=QUI)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = "http://localhost:%d/" % srv.server_address[1]
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-proxy-server"])
        db = Dropbox(); logs = []
        def dispositivo(saved=(), oggetti=(), w=390, h=844, **altro):
            c = b.new_context(viewport={"width": w, "height": h}, locale="it-IT")
            c.route(lambda u: "dropbox" in (urlparse(u).hostname or ""), db); c.route(lambda u: "googleapis" in u or "gstatic" in u, lambda r: r.abort())
            st = {"v": 2, "data": {"lang": "it", "mode": "light", "trip": None, "saved": list(saved), "customItems": list(oggetti), "recent": {}, "units": {"vol": "L", "w": "kg"}, "hintOff": False, "screen": "start", **altro}}
            c.add_init_script("if(!localStorage.prova){localStorage.prova=1;localStorage.setItem('sero.state',%s)}" % json.dumps(json.dumps(st)))
            p = c.new_page(); p.on("pageerror", lambda e: logs.append(str(e))); p.goto(base); entra(p); return p
        def entra(p): p.wait_for_selector(".breathe"); p.wait_for_timeout(150); p.mouse.click(180, 300); p.wait_for_selector(".sincro")
        detto = lambda p, t: p.wait_for_function("t => (document.querySelector('[role=status]') || {textContent: ''}).textContent.includes(t)", arg=t, timeout=20000)
        icona = lambda p, s: p.wait_for_function("s => document.querySelector('.sincro .c-' + s)", arg=s, timeout=20000)
        dati = lambda p: (p.wait_for_timeout(500), json.loads(p.evaluate("localStorage.getItem('sero.state')"))["data"])[1]
        nomi = lambda p: sorted(t["nome"] for t in dati(p)["saved"])
        foto = lambda p, n: IMG and p.screenshot(path=os.path.join(IMG, "ser-" + n + ".png"))
        larga = lambda p: p.evaluate("document.documentElement.scrollWidth <= innerWidth && document.querySelector('.sincro').getBoundingClientRect().right <= innerWidth")
        def collega(p, v="Collega Dropbox"):
            p.click(".sincro"); p.wait_for_selector("#sincro"); p.wait_for_timeout(400); foto(p, "impostazioni"); p.locator("#sincro button", has_text=v).click(); p.wait_for_function("location.search === '' && document.querySelector('.breathe')"); entra(p)
        def allinea(p): p.wait_for_function("!document.querySelector('.c-giro')"); n = db.n.count("download"); p.click(".sincro"); detto(p, "Allineato"); assert db.n.count("download") > n; p.wait_for_function("!document.querySelector('[role=status]')")
        carta = lambda p, n: p.locator(".hscroll.snap > div", has_text=n)
        def togli(p, n): x = carta(p, n).locator("button"); x.last.click(); p.get_by_text("Eliminare?").click()
        ok = lambda n: print("ok  ", n)

        A = dispositivo([lista("a1", "Parigi"), lista("a2", "Lisbona")], [{"cid": "c1", "key": "Drone", "name": "Drone", "cat": "elettronica", "vol": 2, "kg": 1, "custom": True}]); icona(A, "spenta"); foto(A, "spenta")
        collega(A); detto(A, "Allineato con Dropbox"); icona(A, "ok"); foto(A, "ok"); assert sorted(db.stato["liste"]) == ["a1", "a2"] and list(db.stato["oggetti"]) == ["c1"]; ok("A collega: file creato, icona ed esito")
        B = dispositivo([lista("b1", "Oslo")], w=320, h=640, units={"vol": "L", "w": "lb"}, mode="dark"); assert larga(B); collega(B); detto(B, "arrivate novit"); foto(B, "novita-320"); assert nomi(B) == ["Lisbona", "Oslo", "Parigi"] and dati(B)["customItems"][0]["cid"] == "c1"
        assert next(t for t in dati(B)["saved"] if t["id"] == "a1")["bags"][0]["limit"].replace(".", ",") == "22,0", dati(B)["saved"]; assert dati(B)["units"]["w"] == "lb" and dati(B)["mode"] == "dark"; ok("B: unione, limiti dei bagagli convertiti in libbre, tema e unità restano suoi")
        n = len(db.n); B.wait_for_timeout(7000); assert db.n[n:].count("upload") == 0; allinea(B); allinea(A); allinea(B); assert "upload" not in db.n[-3:] or db.n[-1] == "download"; assert nomi(A) == ["Lisbona", "Oslo", "Parigi"]; ok("nessun giro a vuoto, A riceve")
        r = db.rev; allinea(A); allinea(B); assert db.rev == r; ok("senza modifiche non si riscrive nulla")

        # modifica dall'interfaccia, invio da solo
        carta(A, "Parigi").locator("button").first.click(); A.wait_for_selector("input"); assert larga(A); foto(A, "lista"); A.locator(".ondark input").first.fill("Parigi e Lione"); icona(A, "attesa"); icona(A, "ok"); assert db.stato["liste"]["a1"]["d"]["nome"] == "Parigi e Lione"
        carta(B, "Parigi").locator("button").first.click(); B.wait_for_selector(".ondark input"); assert larga(B); allinea(B); assert B.locator(".ondark input").first.input_value() == "Parigi e Lione"; foto(B, "lista-320"); ok("modifica: anello, invio da solo, la lista aperta altrove si aggiorna")
        r = db.rev; B.wait_for_timeout(7000); allinea(A); allinea(B); assert db.rev - r <= 1, db.rev - r; r = db.rev; allinea(A); allinea(B); assert db.rev == r; ok("niente rimpallo fra dispositivi")
        # eliminazione, anche della lista aperta altrove
        A.reload(); A.wait_for_timeout(200)
        A.evaluate("0"); entra(A); A.locator(".ondark button").first.wait_for(); 
        if A.locator(".hscroll.snap > div").count() == 0: A.evaluate("() => { const s = JSON.parse(localStorage.getItem('sero.state')); s.data.trip = null; s.data.screen = 'start'; localStorage.setItem('sero.state', JSON.stringify(s)); }"); A.goto(base); entra(A)
        icona(A, "ok"); togli(A, "Parigi"); allinea(A); allinea(B); assert nomi(B) == ["Lisbona", "Oslo"] and dati(B)["trip"] is None and B.locator(".hscroll.snap > div").count() == 2; allinea(A); assert nomi(A) == ["Lisbona", "Oslo"]; ok("eliminazione: arriva, chiude la lista aperta e non torna")

        # tutte e due insieme: B scrive fra lo scaricamento e l'invio di A
        def altro(): s = db.stato; s["liste"]["z1"] = {"at": 5000, "w": "kg", "d": lista("z1", "Roma", 5000)}; db.file = json.dumps(s); db.rev += 1
        carta(A, "Oslo").locator("button").nth(2).click(); db.durante = altro; allinea(A); allinea(B); assert len(nomi(A)) == 4 and nomi(A) == nomi(B) and "Roma" in nomi(A), nomi(A); ok("scritture insieme: nessuna persa")
        # oggetto creato: modifica ed eliminazione
        A.evaluate("0"); A.locator(".ondark button").last.click(); A.get_by_text("I miei oggetti").first.click() if A.get_by_text("I miei oggetti").count() else A.locator("#sincro + div button").click(); A.wait_for_timeout(300)
        A.locator("[title=Duplica]").last.click(); A.wait_for_timeout(600); A.keyboard.press("Escape"); A.goto(base); entra(A); allinea(A); allinea(B); assert len(dati(B)["customItems"]) == 2; ok("oggetti creati: arrivano")

        A.context.set_offline(True); icona(A, "rete"); A.click(".sincro"); detto(A, "Senza rete"); foto(A, "rete"); carta(A, "Roma").locator("button").nth(2).click(); A.wait_for_timeout(500); A.context.set_offline(False); icona(A, "ok"); allinea(B); assert len(nomi(B)) == 5; ok("senza rete: trattino, poi riparte da solo")
        db.guasto = 500; A.click(".sincro"); detto(A, "Non allineato"); icona(A, "errore"); foto(A, "errore"); db.guasto = None; allinea(A); ok("errore: detto e segnato, poi si riprende")
        s = db.file; db.file = "{}"; A.click(".sincro"); detto(A, "non si legge"); assert db.file == "{}"; db.file = s; allinea(A); ok("file illeggibile: non sovrascritto")
        # memoria dell'app svuotata: nessuna eliminazione parte
        B.evaluate("localStorage.removeItem('sero.state')"); B.goto(base); entra(B); detto(B, "arrivate novit"); assert len(nomi(B)) == 5 and len(db.stato["liste"]) == 5; ok("dati del dispositivo persi: tornano da Dropbox, nessuna cancellazione")
        db.revocato = True; A.evaluate("const m = JSON.parse(localStorage['sero.sync']); m.conf.scade = 0; localStorage['sero.sync'] = JSON.stringify(m)"); A.click(".sincro"); detto(A, "ricollega"); icona(A, "errore"); db.revocato = False; collega(A); detto(A, "Allineato"); ok("collegamento scaduto: detto, si ricollega")
        A.locator(".ondark button").last.click(); A.locator("#sincro button", has_text="Scollega").click(); detto(A, "scollegato"); icona(A, "spenta"); A.wait_for_timeout(300); assert db.n[-1] == "revoke" and len(nomi(A)) == 5; ok("scollega: le liste restano")
        for l, v, t in (("en", "Connect Dropbox", "Synced"), ("es", "Conectar Dropbox", "Sincronizado")):
            C = dispositivo(w=320, h=640, lang=l); collega(C, v); detto(C, t); foto(C, l)
        ok("inglese e spagnolo")
        assert not logs, logs
        b.close()
    print("Tutte le prove passano")
main()
