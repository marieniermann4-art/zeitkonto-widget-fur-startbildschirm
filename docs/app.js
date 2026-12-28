"use strict";
// Zeitkonto als Web-App. Alle Daten bleiben im Browser (localStorage), es wird nichts verschickt.
const $ = id => document.getElementById(id), KEY = "zeitkonto", MIN = 60000, DAY = 86400000;
const BILDER = { "Die Zeichnerin": ["zeichnerin.jpg", "Gemälde von Marie Denise Villers, 1801"], "Die Malerin": ["malerin.jpg", "Gemälde von Adélaïde Labille-Guiard, 1785"], "Das rosa Kleid": ["rosa-kleid.jpg", "Gemälde von Berthe Morisot, um 1870"], "Im Garten": ["garten.jpg", "Gemälde von Berthe Morisot, um 1883"], "Der Spiegel": ["spiegel.jpg", "Gemälde von Élisabeth Louise Vigée Le Brun, 1787"], "Drei Frauen": ["drei-frauen.svg", "Zeichnung: drei Frauen im Profil"], "Ohne Bild": null };
const LANDS = { "Nur bundesweite": "DE", "Baden-Württemberg": "BW", "Bayern": "BY", "Berlin": "BE", "Brandenburg": "BB", "Bremen": "HB", "Hamburg": "HH", "Hessen": "HE", "Mecklenburg-Vorpommern": "MV", "Niedersachsen": "NI", "Nordrhein-Westfalen": "NW", "Rheinland-Pfalz": "RP", "Saarland": "SL", "Sachsen": "SN", "Sachsen-Anhalt": "ST", "Schleswig-Holstein": "SH", "Thüringen": "TH", "Keine Feiertage": "" };

// ---- Daten. log: [Tag, ein, aus oder null, Art]. Art: 0 gestempelt, 1 Ende fehlte, 2 Abbau, 3 nachgetragen
const LEER = { log: [], s: { von: "09:00", bis: "17:00", uebertrag: 0, land: "Nur bundesweite", frei: false, bild: "Die Zeichnerin" } };
const zeit = t => typeof t === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(t);
const pruefe = d => {   // nimmt nur, was stimmt: auch eine fremde Datei kann so nichts einschleusen
  if (!d || !Array.isArray(d.log) || typeof d.s !== "object" || !d.s) throw new Error("Das ist keine Sicherung vom Zeitkonto");
  const log = d.log.map(e => { if (!Array.isArray(e) || !Number.isInteger(e[0]) || !Number.isFinite(e[1]) || !(e[2] === null || (Number.isFinite(e[2]) && e[2] >= e[1])) || ![0, 1, 2, 3].includes(e[3])) throw new Error("Die Sicherung ist beschädigt"); return e.slice(0, 4); }).sort((a, b) => a[1] - b[1]);
  if (log.slice(0, -1).some(e => e[2] === null)) throw new Error("Die Sicherung ist beschädigt");
  const s = d.s, l = LEER.s;
  return { log, s: { von: zeit(s.von) ? s.von : l.von, bis: zeit(s.bis) ? s.bis : l.bis, uebertrag: Number.isFinite(s.uebertrag) ? s.uebertrag : 0, land: s.land in LANDS ? s.land : l.land, frei: s.frei === true, bild: s.bild in BILDER ? s.bild : l.bild } };
};
let D, kaputt = false;
const lies = () => { try { const roh = localStorage.getItem(KEY); D = roh ? pruefe(JSON.parse(roh)) : structuredClone(LEER); kaputt = false; } catch { D = structuredClone(LEER); kaputt = true; } };
const merke = () => { if (kaputt) { const alt = localStorage.getItem(KEY); if (alt) localStorage.setItem(KEY + "-defekt", alt); kaputt = false; } localStorage.setItem(KEY, JSON.stringify(D)); };

// ---- Kalender
const dayAt = (y, m, d) => Date.UTC(y, m - 1, d) / DAY, dayOf = ms => { const d = new Date(ms); return dayAt(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const msAt = (day, min) => { const p = partsOf(day); return new Date(p.year, p.month - 1, p.n, 0, min).getTime(); };
const minuten = t => +t.slice(0, 2) * 60 + +t.slice(3);
const soll = () => (minuten(D.s.bis) - minuten(D.s.von) + 1440) % 1440;
const easterOf = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return dayAt(y, Math.floor(n / 31), n % 31 + 1); };
const holidaysOf = (year, land) => {
  const e = easterOf(year), all = new Map(), add = (day, name, lands) => { if (land && (!lands || lands.includes(land))) all.set(day, name); };
  add(dayAt(year, 1, 1), "Neujahr"); add(e - 2, "Karfreitag"); add(e + 1, "Ostermontag"); add(dayAt(year, 5, 1), "Tag der Arbeit"); add(e + 39, "Christi Himmelfahrt"); add(e + 50, "Pfingstmontag"); add(dayAt(year, 10, 3), "Tag der Einheit"); add(dayAt(year, 12, 25), "1. Weihnachtstag"); add(dayAt(year, 12, 26), "2. Weihnachtstag");
  add(dayAt(year, 1, 6), "Heilige Drei Könige", "BW BY ST"); add(dayAt(year, 3, 8), "Frauentag", "BE MV"); add(e + 60, "Fronleichnam", "BW BY HE NW RP SL"); add(dayAt(year, 8, 15), "Mariä Himmelfahrt", "BY SL"); add(dayAt(year, 9, 20), "Weltkindertag", "TH");
  add(dayAt(year, 10, 31), "Reformationstag", "BB HB HH MV NI SN ST SH TH"); add(dayAt(year, 11, 1), "Allerheiligen", "BW BY NW RP SL"); const nov = dayAt(year, 11, 22); add(nov - (partsOf(nov).weekday + 4) % 7, "Buß- und Bettag", "SN");
  return all;
};
const holiday = day => { const p = partsOf(day); return (D.s.frei && p.month === 12 && (p.n === 24 ? "Heiligabend" : p.n === 31 ? "Silvester" : null)) || holidaysOf(p.year, LANDS[D.s.land]).get(day) || null; };
const target = day => (partsOf(day).weekday % 6 && !holiday(day) ? soll() : 0);

// ---- Rechnen. Tage ohne Eintrag ändern den Stand nicht
const offen = () => { const e = D.log[D.log.length - 1]; return e && e[2] === null ? e : null; };
const abschliessen = now => { const e = offen(); if (!e || now - e[1] < 14 * 60 * MIN) return; const ende = msAt(e[0], minuten(D.s.von) + soll()); e[2] = target(e[0]) ? Math.max(e[1], ende) : e[1]; e[3] = 1; merke(); };
const rechne = now => {
  const tage = new Map(), o = offen();
  for (const e of D.log) { if (!tage.has(e[0])) tage.set(e[0], { day: e[0], parts: [], ms: 0 }); const d = tage.get(e[0]); d.parts.push(e); d.ms += (e[2] ?? Math.max(now, e[1])) - e[1]; }
  let sum = Math.round(D.s.uebertrag * 60);
  for (const d of tage.values()) { d.min = Math.floor(d.ms / MIN + 1e-6); d.diff = d.min - target(d.day); d.open = !!o && o[0] === d.day; sum += d.open ? Math.max(0, d.diff) : d.diff; }
  return { tage: [...tage.values()].sort((a, b) => b.day - a.day), sum, offen: o };
};
const hm = m => Math.floor(Math.abs(m) / 60) + ":" + String(Math.abs(m) % 60).padStart(2, "0"), signed = m => (m > 0 ? "+" : m < 0 ? "−" : "") + hm(m);
const uhr = ms => new Date(ms).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });
const sage = (day, o = { weekday: "short", day: "numeric", month: "short" }) => new Date(day * DAY).toLocaleDateString("de-DE", { ...o, timeZone: "UTC" });
const teil = e => (e[3] === 2 ? "Überstundenabbau" : uhr(e[1]) + "–" + (e[2] === null ? "jetzt" : uhr(e[2])) + (e[3] === 1 ? " (Ende fehlte)" : ""));

// ---- Handlungen
let uhrwerk;
const melde = text => { $("meldung").textContent = text; $("meldung").hidden = false; clearTimeout(uhrwerk); uhrwerk = setTimeout(() => { $("meldung").hidden = true; }, 5000); };
const einchecken = () => { lies(); const now = Date.now(); abschliessen(now); if (offen()) return melde("Du bist schon eingecheckt"); D.log.push([dayOf(now), now, null, 0]); D.log.sort((a, b) => a[1] - b[1]); merke(); zeige(); melde("Eingecheckt um " + uhr(now)); };
const auschecken = () => { lies(); const now = Date.now(); abschliessen(now); const e = offen(); if (!e) { zeige(); return melde("Du bist nicht eingecheckt"); } if (now - e[1] < MIN) { D.log.pop(); merke(); zeige(); return melde("Unter einer Minute, nicht gezählt"); } e[2] = now; merke(); zeige(); melde("Ausgecheckt um " + uhr(now)); };
const nachtragen = (tag, abbau, von, bis) => {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(tag), now = Date.now(), day = m && dayAt(+m[1], +m[2], +m[3]);
  if (!m) throw new Error("Bitte einen Tag wählen");
  if (day > dayOf(now)) throw new Error("Der Tag liegt in der Zukunft");
  if (abbau) { if (D.log.some(e => e[0] === day)) throw new Error("An dem Tag steht schon etwas. Bitte erst löschen."); if (!target(day)) throw new Error("Der Tag ist ohnehin frei"); const ms = msAt(day, 0); D.log.push([day, ms, ms, 2]); }
  else {
    if (!zeit(von) || !zeit(bis)) throw new Error("Bitte Von und Bis angeben");
    const a = msAt(day, minuten(von)), b = msAt(day, minuten(bis) || 1440);
    if (a >= b) throw new Error("Bis muss nach Von liegen");
    if (b > now) throw new Error("Die Zeit liegt in der Zukunft");
    D.log = D.log.filter(e => !(e[3] === 2 && e[0] === day) && !(a < (e[2] ?? now) && b > e[1])); D.log.push([day, a, b, 3]);   // ersetzt nur, was sich überschneidet
  }
  D.log.sort((x, y) => x[1] - y[1]);
};
const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
const speichere = async (name, inhalt, typ) => {
  if (iphone) {   // die App auf dem Home-Bildschirm kann dort nicht herunterladen: Teilen-Menü, darin „In Dateien sichern“
    const files = [new File([inhalt], name, { type: typ.split(";")[0] })];
    if (navigator.canShare?.({ files })) { try { await navigator.share({ files }); return; } catch (e) { if (e.name === "AbortError") return; } }
  }
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([inhalt], { type: typ })); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
};
const monatVon = day => { const p = partsOf(day); return p.year + "-" + String(p.month).padStart(2, "0"); };
const tabelle = monat => {   // Strichpunkte und BOM: so öffnet das deutsche Excel die Datei richtig
  const alle = rechne(Date.now()).tage.filter(d => !d.open), tage = alle.filter(d => monatVon(d.day) === monat).reverse(), ende = tage[tage.length - 1].day;
  const stand = Math.round(D.s.uebertrag * 60) + alle.filter(d => d.day <= ende).reduce((n, d) => n + d.diff, 0), z = m => (m / 60).toFixed(2).replace(".", ","), voll = d => sage(d, { day: "2-digit", month: "2-digit", year: "numeric" });
  const summe = k => tage.reduce((n, d) => n + d[k], 0), zeilen = tage.map(d => [voll(d.day), sage(d.day, { weekday: "short" }), d.parts.map(e => teil(e) + (e[3] === 3 ? " (nachgetragen)" : "")).join(" + "), z(d.min), z(target(d.day)), z(d.diff), partsOf(d.day).weekday % 6 ? holiday(d.day) ?? "" : ""]);
  return "\ufeff" + [["Datum", "Tag", "Zeiten", "Gearbeitet (h)", "Soll (h)", "Zeitkonto (h)", "Hinweis"], ...zeilen, ["Summe", "", "", z(summe("min")), "", z(summe("diff")), ""], ["Stand gesamt", "", "", "", "", z(stand), ""]].map(r => r.join(";")).join("\r\n") + "\r\n";
};

// ---- Anzeige
const zeige = () => {
  const now = Date.now(), r = rechne(now), heute = dayOf(now), h = r.tage.find(d => d.day === (r.offen ? r.offen[0] : heute)), b = BILDER[D.s.bild];
  $("bild").hidden = !b; if (b && $("bild").getAttribute("src") !== "bilder/" + b[0]) { $("bild").src = "bilder/" + b[0]; $("bild").alt = b[1]; }
  $("summe").textContent = signed(r.sum) + " h";
  $("heute").textContent = r.offen ? "Heute " + hm(h.min) + " h, eingecheckt seit " + uhr(r.offen[1]) : h ? "Heute " + hm(h.min) + " h" : target(heute) ? "Heute " + D.s.von + "–" + D.s.bis : (partsOf(heute).weekday % 6 && holiday(heute)) || "Heute frei";
  $("ein").disabled = !!r.offen; $("aus").disabled = !r.offen;
  $("tage").replaceChildren(...(r.tage.length ? r.tage : [null]).map(d => {
    const li = document.createElement("li"), box = document.createElement("div");
    if (!d) { li.className = "soft"; li.textContent = "Noch keine Einträge"; return li; }
    const name = document.createElement("b"), zeiten = document.createElement("div"), diff = document.createElement("span"), weg = document.createElement("button");
    name.textContent = sage(d.day); zeiten.className = "soft"; zeiten.textContent = d.parts.map(teil).join(", "); box.append(name, zeiten);
    diff.className = "d"; diff.textContent = d.open ? "läuft" : signed(d.diff);
    weg.textContent = "×"; weg.setAttribute("aria-label", sage(d.day) + " löschen");
    weg.onclick = () => { if (confirm("Alle Einträge vom " + sage(d.day) + " löschen?")) { lies(); D.log = D.log.filter(e => e[0] !== d.day); merke(); zeige(); } };
    li.append(box, diff, weg); return li;
  }));
  const monate = [...new Set(r.tage.filter(d => !d.open).map(d => monatVon(d.day)))], alt = $("monat").value; $("exportzeile").hidden = !monate.length;
  if ([...$("monat").options].map(o => o.value).join() !== monate.join()) { $("monat").replaceChildren(...monate.map(m => new Option(sage(dayAt(+m.slice(0, 4), +m.slice(5), 1), { month: "long", year: "numeric" }), m))); if (monate.includes(alt)) $("monat").value = alt; }
};
const wahl = (id, namen) => $(id).replaceChildren(...namen.map(n => new Option(n, n)));
wahl("sLand", Object.keys(LANDS)); wahl("sBild", Object.keys(BILDER));
const fehler = (id, e) => { $(id).textContent = e ? e.message : ""; $(id).hidden = !e; };
document.querySelectorAll("[data-zu]").forEach(b => { b.onclick = () => b.closest("dialog").close(); });
document.querySelectorAll("form").forEach(f => { f.onsubmit = e => { e.preventDefault(); f.querySelector(".main").click(); }; });
$("ein").onclick = einchecken; $("aus").onclick = auschecken;
$("zuNachtrag").onclick = () => { const p = partsOf(dayOf(Date.now())); $("nTag").value = $("nTag").max = p.year + "-" + String(p.month).padStart(2, "0") + "-" + String(p.n).padStart(2, "0"); $("nVon").value = D.s.von; $("nBis").value = D.s.bis; $("nAbbau").checked = false; $("nZeiten").hidden = false; fehler("nFehler"); $("nachtrag").showModal(); };
$("nAbbau").onchange = () => { $("nZeiten").hidden = $("nAbbau").checked; };
$("nOk").onclick = () => { try { lies(); nachtragen($("nTag").value, $("nAbbau").checked, $("nVon").value, $("nBis").value); merke(); $("nachtrag").close(); zeige(); melde("Gespeichert"); } catch (e) { fehler("nFehler", e); } };
$("zuEinstellungen").onclick = () => { const s = D.s; $("sVon").value = s.von; $("sBis").value = s.bis; $("sUebertrag").value = String(s.uebertrag).replace(".", ","); $("sLand").value = s.land; $("sFrei").checked = s.frei; $("sBild").value = s.bild; fehler("sFehler"); $("einstellungen").showModal(); };
$("sOk").onclick = () => { try { const u = $("sUebertrag").value.trim().replace("−", "-").replace(",", ".") || "0"; if (!/^[+-]?\d{1,4}(\.\d+)?$/.test(u)) throw new Error("Der Übertrag ist keine Zahl"); if (!zeit($("sVon").value) || !zeit($("sBis").value)) throw new Error("Bitte Beginn und Ende angeben"); lies(); D.s = { von: $("sVon").value, bis: $("sBis").value, uebertrag: +u, land: $("sLand").value, frei: $("sFrei").checked, bild: $("sBild").value }; merke(); $("einstellungen").close(); zeige(); } catch (e) { fehler("sFehler", e); } };
$("tabelle").onclick = () => { const m = $("monat").value; speichere("Zeitkonto_" + m + ".csv", tabelle(m), "text/csv;charset=utf-8"); };
$("sichern").onclick = () => { speichere("Zeitkonto_Sicherung.json", JSON.stringify(D), "application/json"); };
$("laden").onclick = () => $("datei").click();
$("datei").onchange = async () => { const f = $("datei").files[0]; $("datei").value = ""; if (!f) return; try { const neu = pruefe(JSON.parse(await f.text())); if (!confirm("Sicherung laden? Sie ersetzt alles, was jetzt hier steht.")) return; D = neu; merke(); $("einstellungen").close(); zeige(); melde("Sicherung geladen"); } catch (e) { fehler("sFehler", e instanceof SyntaxError ? new Error("Das ist keine Sicherung vom Zeitkonto") : e); } };

lies(); abschliessen(Date.now()); zeige();
if (kaputt) melde("Die gespeicherten Daten sind nicht lesbar. Bitte lade eine Sicherung.");
if (!matchMedia("(display-mode: standalone)").matches && !navigator.standalone) { $("installieren").hidden = false; $(iphone ? "aufIphone" : "aufAndroid").hidden = false; }
const aktion = new URLSearchParams(location.search).get("aktion");   // langes Tippen auf das App-Symbol
if (aktion) { history.replaceState(null, "", "./"); if (aktion === "ein") einchecken(); if (aktion === "aus") auschecken(); }
const frisch = () => { if (document.hidden) return; lies(); abschliessen(Date.now()); zeige(); };
setInterval(frisch, 20000); document.addEventListener("visibilitychange", frisch); window.addEventListener("storage", frisch);
navigator.storage?.persist?.(); navigator.serviceWorker?.register("sw.js");
