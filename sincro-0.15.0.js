/* sero - sincronizzazione con Dropbox (facoltativa), file leggibile caricato prima dell'app.
   Un solo file, /sero.json, nella cartella che Dropbox riserva all'app: liste di viaggio, oggetti creati ed eliminazioni, ognuno con la sua data.
   Per ogni lista e ogni oggetto vince la versione più recente; un'eliminazione vale se è più recente dell'ultima modifica.
   Restano su ogni dispositivo lingua, tema, unità di misura e oggetti recenti. L'app si aggancia con SeroSync.monta(...). */
(function () {
  "use strict";
  var CHIAVE = "1fzjk26ycubjxj4", FILE = "/sero.json", VOCE = "sero.sync", ATTESA = "sero.sync.attesa";
  var API = "https://api.dropboxapi.com/", CONTENUTI = "https://content.dropboxapi.com/2/files/";
  var T = {
    it: { t: "Sincronizzazione", nota: "Le stesse liste e gli stessi oggetti su più dispositivi, attraverso il tuo Dropbox. Il file resta nella cartella dell'app sul tuo Dropbox, non cifrato da sero.", icona: "Le due frecce in alto dicono lo stato. Un tocco allinea subito.",
      collega: "Collega Dropbox", ora: "Sincronizza ora", scollega: "Scollega", spenta: "Dropbox non è collegato", qui: "Dropbox non è collegato: collegalo da qui", giro: "allineamento in corso", attesa: "modifiche in partenza fra poco", rete: "senza rete, si allinea quando torna", ok: "allineato {g} alle {h}", oggi: "oggi", il: "il ",
      parto: "Allineo con Dropbox", fatto: "Allineato con Dropbox", novita: "Allineato: arrivate novità da Dropbox", senza: "Senza rete: si allinea da solo quando torna", non: "Non allineato: ", serve: "Serve la rete per collegare Dropbox", collegato: "Dropbox collegato", scollegato: "Dropbox scollegato: le liste restano qui e là", annullato: "Collegamento a Dropbox annullato", incompleto: "Collegamento a Dropbox non completato: riprova", noncoll: "Dropbox non collegato: ",
      scaduto: "il collegamento non vale più, ricollega Dropbox", risposta: "Dropbox non risponde, riprova fra poco", permessi: "mancano i permessi sui file di Dropbox", spazio: "lo spazio su Dropbox è finito", illeggibile: "il file su Dropbox non si legge, non l'ho toccato", occupato: "un altro dispositivo sta scrivendo, riprova fra poco", altro: "qualcosa non è andato, riprova" },
    en: { t: "Sync", nota: "The same lists and items on several devices, through your Dropbox. The file stays in the app folder of your Dropbox and is not encrypted by sero.", icona: "The two arrows at the top show the status. Tap to sync now.",
      collega: "Connect Dropbox", ora: "Sync now", scollega: "Disconnect", spenta: "Dropbox is not connected", qui: "Dropbox is not connected: connect it here", giro: "syncing", attesa: "changes leaving shortly", rete: "offline, it will sync when back", ok: "synced {g} at {h}", oggi: "today", il: "on ",
      parto: "Syncing with Dropbox", fatto: "Synced with Dropbox", novita: "Synced: news arrived from Dropbox", senza: "Offline: it will sync by itself when back", non: "Not synced: ", serve: "You need a connection to link Dropbox", collegato: "Dropbox connected", scollegato: "Dropbox disconnected: lists stay in both places", annullato: "Dropbox connection cancelled", incompleto: "Dropbox connection not completed: try again", noncoll: "Dropbox not connected: ",
      scaduto: "the connection has expired, reconnect Dropbox", risposta: "Dropbox is not answering, try again shortly", permessi: "Dropbox file permissions are missing", spazio: "your Dropbox is full", illeggibile: "the file on Dropbox can't be read, I left it untouched", occupato: "another device is writing, try again shortly", altro: "something went wrong, try again" },
    es: { t: "Sincronización", nota: "Las mismas listas y objetos en varios dispositivos, a través de tu Dropbox. El archivo queda en la carpeta de la app en tu Dropbox, sin cifrar por sero.", icona: "Las dos flechas de arriba muestran el estado. Un toque sincroniza ahora.",
      collega: "Conectar Dropbox", ora: "Sincronizar ahora", scollega: "Desconectar", spenta: "Dropbox no está conectado", qui: "Dropbox no está conectado: conéctalo aquí", giro: "sincronizando", attesa: "cambios a punto de salir", rete: "sin red, se sincroniza cuando vuelva", ok: "sincronizado {g} a las {h}", oggi: "hoy", il: "el ",
      parto: "Sincronizo con Dropbox", fatto: "Sincronizado con Dropbox", novita: "Sincronizado: hay novedades de Dropbox", senza: "Sin red: se sincroniza solo cuando vuelva", non: "No sincronizado: ", serve: "Hace falta red para conectar Dropbox", collegato: "Dropbox conectado", scollegato: "Dropbox desconectado: las listas quedan en ambos sitios", annullato: "Conexión con Dropbox cancelada", incompleto: "Conexión con Dropbox no completada: inténtalo de nuevo", noncoll: "Dropbox no conectado: ",
      scaduto: "la conexión ha caducado, vuelve a conectar Dropbox", risposta: "Dropbox no responde, inténtalo en un momento", permessi: "faltan los permisos sobre los archivos de Dropbox", spazio: "tu Dropbox está lleno", illeggibile: "el archivo de Dropbox no se puede leer, no lo he tocado", occupato: "otro dispositivo está escribiendo, inténtalo en un momento", altro: "algo ha fallado, inténtalo de nuevo" }
  };
  var app = null, fase = "", errore = "", corso = false, ancora = false, chi = "", timer = null, ascolta = [], visti = null;
  var tx = function (k) { return (T[app ? app.leggi().lang : "it"] || T.it)[k] || k; };

  /* ---------- memoria: { conf: { rinnovo, accesso, scade, ultimo }, upd: { cid: data }, gone: { "t:id" | "c:cid": data } } ---------- */
  function mem() { try { return Object.assign({ conf: null, upd: {}, gone: {} }, JSON.parse(localStorage.getItem(VOCE) || "{}")); } catch (e) { return { conf: null, upd: {}, gone: {} }; } }
  function tieni(campi) { try { localStorage.setItem(VOCE, JSON.stringify(Object.assign(mem(), campi))); return true; } catch (e) { return false; } }
  function conf(campi) { return tieni({ conf: campi === null ? null : Object.assign({}, mem().conf, campi) }); }
  var possibile = function () { return !!(window.crypto && crypto.subtle && window.fetch) && window.top === window.self && /^https:|^http:\/\/localhost/.test(location.href); };
  function guasto(k, tipo) { var e = new Error(k); e.tipo = tipo || "altro"; return e; }

  /* ---------- cosa è cambiato: confronto con l'ultima fotografia presa in questa finestra ---------- */
  function foto(d) {
    var f = {};
    (d.saved || []).forEach(function (t) { f["t:" + t.id] = t.updatedAt || 1; });
    (d.customItems || []).forEach(function (o) { f["c:" + o.cid] = JSON.stringify(o); });
    return f;
  }
  function traccia(d) {
    var f = foto(d), prima = visti, m = mem(), diverso = false, t = Date.now();
    visti = f;
    if (!prima) return;
    Object.keys(f).forEach(function (k) {
      if (prima[k] === f[k]) return;
      diverso = true; delete m.gone[k];
      if (k[0] === "c") m.upd[k.slice(2)] = t;
    });
    Object.keys(prima).forEach(function (k) { if (!(k in f)) { diverso = true; m.gone[k] = t; delete m.upd[k.slice(2)]; } });
    if (!diverso) return;
    tieni({ upd: m.upd, gone: m.gone });
    if (m.conf && !corso) { clearTimeout(timer); timer = setTimeout(function () { timer = null; gira(); }, 5000); mostra(); }
    if (corso) ancora = true;
  }
  /* file: { app, v, liste: { id: { at, w, d } }, oggetti: { cid: { at, d } }, via: { chiave: at } } */
  function unisci(la) {
    var d = app.leggi(); traccia(d);
    var m = mem(), w = d.units.w, file = { app: "sero", v: 1, liste: {}, oggetti: {}, via: {} }, manda = !la, arriva = false;
    var liste = [], oggetti = [], via = {}, upd = {}, qui = {};
    (d.saved || []).forEach(function (t) { qui["t:" + t.id] = { at: t.updatedAt || 1, w: w, d: t }; });
    (d.customItems || []).forEach(function (o) { qui["c:" + o.cid] = { at: m.upd[o.cid] || 1, d: o }; });
    var li = {}; la = la || { liste: {}, oggetti: {}, via: {} };
    Object.keys(la.liste).forEach(function (k) { li["t:" + k] = la.liste[k]; });
    Object.keys(la.oggetti).forEach(function (k) { li["c:" + k] = la.oggetti[k]; });
    var chiavi = Object.keys(Object.assign({}, qui, li, m.gone, la.via));
    chiavi.forEach(function (k) {
      var a = qui[k], b = li[k], tolto = Math.max(m.gone[k] || 0, la.via[k] || 0), meglio = !b || (a && a.at > b.at) ? a : b;
      if (!meglio || tolto > meglio.at) {
        via[k] = file.via[k] = tolto;
        if (a) arriva = true;
        if (b || !la.via[k]) manda = true;
        return;
      }
      if (la.via[k]) manda = true;
      if (meglio !== b) manda = true;
      if (k[0] === "t") file.liste[k.slice(2)] = meglio; else { file.oggetti[k.slice(2)] = meglio; upd[k.slice(2)] = meglio.at; }
      var mio = a && a.at >= meglio.at ? a.d : null;   /* a parità di data resta la copia di qui */
      if (!mio) { arriva = true; mio = k[0] === "t" && meglio.w && meglio.w !== w ? app.converti(meglio.d, meglio.w, w) : meglio.d; }
      (k[0] === "t" ? liste : oggetti).push(mio);
    });
    tieni({ upd: upd, gone: via });
    if (arriva) {
      var aperta = d.trip ? liste.filter(function (t) { return t.id === d.trip.id; })[0] || null : undefined;
      if (aperta && aperta === (d.saved || []).filter(function (t) { return t.id === d.trip.id; })[0]) aperta = undefined;   /* non è cambiata: non si tocca */
      visti = foto({ saved: liste, customItems: oggetti });
      app.applica({ saved: liste, customItems: oggetti, trip: aperta });
    }
    return { file: file, manda: manda, arriva: arriva };
  }

  /* ---------- rete ---------- */
  function posta(url, opz) { return fetch(url, Object.assign({ method: "POST", cache: "no-store" }, opz)).catch(function () { throw guasto("senza", "rete"); }); }
  async function gettone(campi) {
    var r = await posta(API + "oauth2/token", { body: new URLSearchParams(Object.assign({ client_id: CHIAVE }, campi)) });
    var j = await r.json().catch(function () { return {}; });
    if (!r.ok || !j.access_token) throw j.error === "invalid_grant" ? guasto("scaduto", "scaduto") : guasto("risposta");
    return { accesso: j.access_token, scade: Date.now() + (j.expires_in || 14400) * 1000 - 60000, rinnovo: j.refresh_token || campi.refresh_token };
  }
  async function file(cosa, arg, body, legame) {
    for (var giro = 0; ; giro++) {
      var c = mem().conf;
      if (!c || c.rinnovo !== legame) throw guasto("", "annullato");
      if (giro || c.scade < Date.now()) {
        var n = await gettone({ grant_type: "refresh_token", refresh_token: c.rinnovo });
        c = mem().conf; if (!c || c.rinnovo !== legame) throw guasto("", "annullato");
        conf(n); c = mem().conf;
      }
      var h = { Authorization: "Bearer " + c.accesso, "Dropbox-API-Arg": JSON.stringify(arg) };
      if (body) h["Content-Type"] = "application/octet-stream";
      var r = await posta(CONTENUTI + cosa, { headers: h, body: body });
      if (r.ok) return { r: r };
      var t = await r.text().catch(function () { return ""; });
      if (/missing_scope/.test(t)) throw guasto("permessi");
      if (r.status === 401 && !giro) continue;
      if (r.status === 401) throw guasto("scaduto", "scaduto");
      if (/not_found/.test(t)) return { manca: true };
      if (/insufficient_space/.test(t)) throw guasto("spazio");
      if (/conflict/.test(t)) return { conflitto: true };
      throw guasto("risposta");
    }
  }

  /* ---------- il giro ---------- */
  function dici(msg, soloTocco) { var c = chi; chi = ""; if (c && !(soloTocco && c !== "tocco")) app.dici(msg); }
  function mostra(f, e) { if (f !== undefined) fase = f; if (e !== undefined) errore = e; ascolta.slice().forEach(function (x) { x(); }); }
  async function gira(da) {
    if (da) chi = da;
    var c = mem().conf;
    if (!c) return;
    if (corso) { ancora = true; return; }
    if (navigator.onLine === false) { mostra("rete"); return dici(tx("senza"), true); }
    clearTimeout(timer); timer = null; corso = true; ancora = false; mostra("giro");
    var legame = c.rinnovo, novita = false, fatto = false;
    try {
      for (var i = 0; i < 5 && !fatto; i++) {
        var e = await file("download", { path: FILE }, null, legame), la = null, rev = "";
        if (e.r) {
          rev = JSON.parse(e.r.headers.get("Dropbox-API-Result") || "{}").rev;
          la = await e.r.json().catch(function () { return null; });
          if (!la || la.app !== "sero" || la.v !== 1 || !la.liste || !la.oggetti || !la.via || !rev) throw guasto("illeggibile");
          if ((mem().conf || {}).rinnovo !== legame) throw guasto("", "annullato");
        }
        var u = unisci(la);
        novita = novita || u.arriva;
        if (u.manda) {
          var s = await file("upload", { path: FILE, mode: rev ? { ".tag": "update", update: rev } : { ".tag": "add" }, autorename: false, mute: true, strict_conflict: true }, JSON.stringify(u.file), legame);
          if (!s.r) continue;   /* ha scritto un altro dispositivo: si riparte da ciò che ha scritto */
        }
        fatto = true;
      }
      if (!fatto) throw guasto("occupato");
      if ((mem().conf || {}).rinnovo !== legame) throw guasto("", "annullato");
      conf({ ultimo: Date.now() }); mostra("", ""); dici(tx(novita ? "novita" : "fatto"));
    } catch (x) {
      if (x.tipo === "annullato") mostra("");
      else if (x.tipo === "rete") { mostra("rete"); dici(tx("senza"), true); }
      else if (x.tipo === "scaduto") { conf(null); mostra("", "scaduto"); chi = ""; app.dici(tx("non") + tx("scaduto")); }
      else { if (!x.tipo) console.error(x); mostra("", x.tipo ? x.message : "altro"); dici(tx("non") + tx(errore)); }
    } finally {
      corso = false;
      if (ancora && mem().conf && !errore && fase !== "rete") { ancora = false; timer = setTimeout(function () { timer = null; gira(); }, 1500); mostra(); }
    }
  }
  function stato() {
    var c = mem().conf;
    if (!c) return errore ? ["errore", tx(errore)] : ["spenta", tx("spenta")];
    if (fase === "giro") return ["giro", tx("giro")];
    if (fase === "rete") return ["rete", tx("rete")];
    if (errore) return ["errore", tx(errore)];
    if (timer || !c.ultimo) return ["attesa", tx("attesa")];
    var d = new Date(c.ultimo), due = function (n) { return String(n).padStart(2, "0"); };
    return ["ok", tx("ok").replace("{g}", d.toDateString() === new Date().toDateString() ? tx("oggi") : tx("il") + due(d.getDate()) + "/" + due(d.getMonth() + 1)).replace("{h}", due(d.getHours()) + ":" + due(d.getMinutes()))];
  }

  /* ---------- collegare e scollegare ---------- */
  function url64(u8) { return btoa(String.fromCharCode.apply(null, u8)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
  function caso(n) { return url64(crypto.getRandomValues(new Uint8Array(n))); }
  async function collega() {
    if (navigator.onLine === false) return app.dici(tx("serve"));
    var v = caso(48), s = caso(18), ritorno = location.origin + location.pathname;
    try { localStorage.setItem(ATTESA, JSON.stringify({ v: v, s: s, ritorno: ritorno })); } catch (e) { return app.dici(tx("incompleto")); }
    var sfida = url64(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v))));
    location.assign("https://www.dropbox.com/oauth2/authorize?" + new URLSearchParams({ client_id: CHIAVE, response_type: "code", code_challenge: sfida, code_challenge_method: "S256", token_access_type: "offline", redirect_uri: ritorno, state: s }));
  }
  async function ritorno() {
    var q = new URLSearchParams(location.search);
    if (!q.has("state") || !(q.has("code") || q.has("error"))) return false;
    var at = null;
    try { at = JSON.parse(localStorage.getItem(ATTESA)); localStorage.removeItem(ATTESA); } catch (e) { /* sotto */ }
    history.replaceState(null, "", location.pathname);
    if (!at || at.s !== q.get("state")) app.dici(tx("incompleto"));
    else if (!q.has("code")) app.dici(tx("annullato"));
    else try {
      mostra("giro");
      var c = await gettone({ grant_type: "authorization_code", code: q.get("code"), code_verifier: at.v, redirect_uri: at.ritorno });
      if (!tieni({ conf: c })) throw guasto("altro");
      app.dici(tx("collegato")); gira("tocco");
    } catch (e) { mostra("", ""); app.dici(tx("noncoll") + tx(e.message)); }
    return true;
  }
  function scollega() {
    var c = mem().conf; clearTimeout(timer); timer = null; conf(null); mostra("", "");
    if (c) posta(API + "2/auth/token/revoke", { headers: { Authorization: "Bearer " + c.accesso } }).catch(function () {});
    app.dici(tx("scollegato"));
  }
  function tocca() {
    if (!mem().conf) { app.apri(); return app.dici(tx("qui")); }
    if (navigator.onLine !== false) app.dici(tx("parto"));
    gira("tocco");
  }

  window.SeroSync = {
    possibile: possibile, stato: stato, testo: tx, tocca: tocca, collega: collega, scollega: scollega,
    collegato: function () { return !!mem().conf; },
    ascolta: function (f) { ascolta.push(f); return function () { ascolta = ascolta.filter(function (x) { return x !== f; }); }; },
    traccia: traccia,
    segni: { spenta: "M18.5 16.3v4.4M16.3 18.5h4.4", giro: "M16.4 18.5v.01M18.5 18.5v.01M20.6 18.5v.01", ok: "M16.4 18.7l1.5 1.5l2.7-3.2", attesa: "", rete: "M16.4 18.5h4.2", errore: "M18.5 15.9v3M18.5 21v.01" },
    monta: async function (a) {
      app = a; visti = visti || foto(a.leggi());
      if (!possibile()) return;
      mostra();
      addEventListener("online", function () { gira(); });
      addEventListener("offline", function () { if (mem().conf) mostra("rete"); });
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible" || timer) gira(); });
      if (!(await ritorno())) gira("apertura");
    }
  };
})();
