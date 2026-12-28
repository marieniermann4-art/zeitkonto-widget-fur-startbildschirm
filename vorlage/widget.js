// Zeitkonto, Vorlage zum Weitergeben: einchecken, auschecken, Stand sehen.
// Arbeitszeit und Übertrag stellt jede Person selbst ein (Einstellungen). Im Code stehen keine persönlichen Daten.
const settingsOf = ctx => ctx.settings ?? Object.fromEntries(Object.entries(widget.settings).map(([k, s]) => [k, s.default]));
const TIMES = Array.from({ length: 48 }, (_, i) => String(i >> 1).padStart(2, "0") + (i % 2 ? ":30" : ":00"));
const planOf = ctx => { const s = settingsOf(ctx), m = t => +t.slice(0, 2) * 60 + +t.slice(3), from = m(s.from); return { from, len: (m(s.to) - from + 1440) % 1440, text: s.from + "–" + s.to, carry: Math.round((+s.carry || 0) * 60) }; };
const M = Modifier, P = ColorProvider, { Normal, SemiBold, Bold } = FontWeight, middle = Alignment.CenterVertically, gap = Arrangement.spacedBy, MIN = 60000;
const K = { ground: P("#E9E2DD", "#2A2423"), panel: P("#F7F4F1", "#1D1918"), ink: P("#2E2624", "#F3ECE7"), soft: P("#65564F", "#C3B3AB"), accent: P("#5B4540", "#DCC3B7"), onAccent: P("#FFFFFF", "#2A2020"), line: P("#A8978F", "#75655E"), track: P("#CFC2BA", "#4A403D") };

const DAY = 86400000;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const dayOf = (when, zone) => { const p = {}; for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value; return dayAt(p.year, p.month, p.day); };
const partsOf = day => { const d = new Date(day * DAY); return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, n: d.getUTCDate(), weekday: d.getUTCDay() }; };
const sayDay = (day, locale, options = { weekday: "short", month: "short", day: "numeric" }) => formatOf(locale, { ...options, timeZone: "UTC" }).format(new Date(day * DAY));
const midnights = (now, n = 3) => Array.from({ length: n }, (_, i) => { const d = new Date(now); return { at: new Date(d.getFullYear(), d.getMonth(), d.getDate() + i + 1).getTime() + 1000, state: {} }; });
const clock = (ms, zone) => formatOf("de-DE", { timeZone: zone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(ms));
const minuteOf = (ms, zone) => { const [h, m] = clock(ms, zone).split(":"); return +h * 60 + +m; };

// Gesetzliche Feiertage nach Bundesland (für alle, dann je Land). Dazu auf Wunsch Heiligabend und Silvester.
const LANDS = { "Nur bundesweite": "DE", "Baden-Württemberg": "BW", "Bayern": "BY", "Berlin": "BE", "Brandenburg": "BB", "Bremen": "HB", "Hamburg": "HH", "Hessen": "HE", "Mecklenburg-Vorpommern": "MV", "Niedersachsen": "NI", "Nordrhein-Westfalen": "NW", "Rheinland-Pfalz": "RP", "Saarland": "SL", "Sachsen": "SN", "Sachsen-Anhalt": "ST", "Schleswig-Holstein": "SH", "Thüringen": "TH", "Keine Feiertage": "" };
const easterOf = y => { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - c % 4) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return dayAt(y, Math.floor(n / 31), n % 31 + 1); };
const HOLIDAYS = new Map(), holidaysOf = (year, land) => {
  const key = year + land; if (HOLIDAYS.has(key)) return HOLIDAYS.get(key);
  const e = easterOf(year), all = new Map(), add = (day, name, lands) => { if (land && (!lands || lands.includes(land))) all.set(day, name); };
  add(dayAt(year, 1, 1), "Neujahr"); add(e - 2, "Karfreitag"); add(e + 1, "Ostermontag"); add(dayAt(year, 5, 1), "Tag der Arbeit"); add(e + 39, "Christi Himmelfahrt"); add(e + 50, "Pfingstmontag"); add(dayAt(year, 10, 3), "Tag der Einheit"); add(dayAt(year, 12, 25), "1. Weihnachtstag"); add(dayAt(year, 12, 26), "2. Weihnachtstag");
  add(dayAt(year, 1, 6), "Heilige Drei Könige", "BW BY ST"); add(dayAt(year, 3, 8), "Frauentag", "BE MV"); add(e + 60, "Fronleichnam", "BW BY HE NW RP SL"); add(dayAt(year, 8, 15), "Mariä Himmelfahrt", "BY SL"); add(dayAt(year, 9, 20), "Weltkindertag", "TH");
  add(dayAt(year, 10, 31), "Reformationstag", "BB HB HH MV NI SN ST SH TH"); add(dayAt(year, 11, 1), "Allerheiligen", "BW BY NW RP SL"); const nov = dayAt(year, 11, 22); add(nov - (partsOf(nov).weekday + 4) % 7, "Buß- und Bettag", "SN");
  HOLIDAYS.set(key, all); return all;
};
const holiday = (ctx, day) => { const s = settingsOf(ctx), p = partsOf(day); return (s.eves && p.month === 12 && (p.n === 24 ? "Heiligabend" : p.n === 31 ? "Silvester" : null)) || holidaysOf(p.year, LANDS[s.land] ?? "").get(day) || null; };

// log: [Tag, ein, aus oder null, Art]. Art: 0 gestempelt, 1 Ende fehlte, 2 Abbau (ganzer Tag), 3 nachgetragen. Mehrere Einträge am Tag sind erlaubt.
const target = (ctx, day) => (partsOf(day).weekday % 6 && !holiday(ctx, day) ? planOf(ctx).len : 0);
// Nachtragen: "28.12. 8:00-14:00", "gestern 18-19:30", "heute 8-14, 18-19", "5.1. Abbau", "28.12. löschen"
const msAt = (day, min, zone) => { let ms = day * DAY + min * MIN; for (let i = 0; i < 2; i++) ms -= ((dayOf(ms, zone) - day) * 1440 + minuteOf(ms, zone) - min) * MIN; return ms; };
const parse = (text, today) => {
  let rest = text.toLowerCase().trim().replace(/^(mo|di|mi|do|fr|sa|so)[a-z]*\.?,?\s+/, ""), day = today;
  const word = rest.match(/^(heute|vorgestern|gestern)/), date = rest.match(/^(\d{1,2})\.\s?(\d{1,2})(?:\.\s?(\d{4}|\d{2}(?=[\s,]))?)?(?=[\s,:])/);
  if (word) { day = today - { heute: 0, gestern: 1, vorgestern: 2 }[word[0]]; rest = rest.slice(word[0].length); }
  else if (date && +date[2] >= 1 && +date[2] <= 12) {
    const of = y => { const d = dayAt(y, +date[2], +date[1]); return partsOf(d).n === +date[1] && partsOf(d).month === +date[2] ? d : NaN; }, year = partsOf(today).year;
    day = date[3] ? of(+date[3] + (date[3].length === 2 ? 2000 : 0)) : of(year) <= today ? of(year) : of(year - 1); rest = rest.slice(date[0].length);
  }
  rest = rest.replace(/^[\s,:]+/, "").trim();
  if (!(day <= today && day > today - 370)) throw new Error("Datum nicht erkannt oder in der Zukunft");
  if (/^(abbau|überstundenabbau|zeitausgleich)$/.test(rest)) return { day, kind: "abbau" };
  if (/^(löschen|loeschen)$/.test(rest)) return { day, kind: "delete" };
  const ranges = rest.split(/\s*(?:,|\+|;| und )\s*/).map(part => {
    const m = part.match(/^(?:von )?(\d{1,2})(?:[:.](\d{2}))?\s*(?:uhr)?\s*(?:-|–|bis)\s*(\d{1,2})(?:[:.](\d{2}))?\s*(?:uhr)?$/), a = m && +m[1] * 60 + +(m[2] ?? 0), b = m && +m[3] * 60 + +(m[4] ?? 0);
    if (!m || +(m[2] ?? 0) > 59 || +(m[4] ?? 0) > 59 || a >= b || b > 1440) throw new Error("Bitte so: 28.12. 8:00-14:00");
    return [a, b];
  }).sort((a, b) => a[0] - b[0]);
  if (ranges.some((x, i) => i && x[0] < ranges[i - 1][1])) throw new Error("Zeiten überschneiden sich");
  return { day, kind: "times", ranges };
};
const settle = ctx => ctx.state.log.map(e => {   // Auschecken vergessen: nach 14 Stunden zählt das Ende der Arbeitszeit
  if (e[2] !== null || ctx.now - e[1] < 14 * 60 * MIN) return e;
  return [e[0], e[1], e[1] + Math.max(0, target(ctx, e[0]) ? planOf(ctx).from + planOf(ctx).len - minuteOf(e[1], ctx.timeZone) : 0) * MIN, 1];
});
const read = ctx => {
  const log = settle(ctx), last = log[log.length - 1], open = last && last[2] === null ? last : null, today = open ? open[0] : dayOf(ctx.now, ctx.timeZone), days = new Map();
  for (const e of log) { if (!days.has(e[0])) days.set(e[0], { day: e[0], parts: [], ms: 0 }); const d = days.get(e[0]); d.parts.push(e); d.ms += (e[2] ?? ctx.now) - e[1]; }
  let sum = planOf(ctx).carry + (ctx.state.carry ?? 0);
  for (const d of days.values()) { d.min = Math.floor(d.ms / MIN + 1e-6); d.off = d.parts.some(p => p[3] === 2); d.diff = d.min - target(ctx, d.day); d.open = !!open && d.day === today; sum += d.open ? Math.max(0, d.diff) : d.diff; }
  return { log, open, today, days: [...days.values()].reverse(), now: days.get(today), sum };
};
const hm = min => Math.floor(Math.abs(min) / 60) + ":" + String(Math.abs(min) % 60).padStart(2, "0");
const signed = min => (min > 0 ? "+" : min < 0 ? "−" : "") + hm(min);

// Export: 1 Monat als Tabelle in Google Drive (Google Sheets, von dort als Excel). Nur abgeschlossene Zeiten.
const monthOf = day => { const p = partsOf(day); return p.year * 100 + p.month; };
const words = min => (min < 0 ? "minus " : "") + Math.floor(Math.abs(min) / 60) + " h " + Math.abs(min) % 60 + " min";
const exportOf = (ctx, r) => {
  const closed = r.days.filter(d => !d.open), sent = ctx.state.sent ?? {}, sig = m => closed.filter(d => monthOf(d.day) === m).reduce((n, d) => n + d.parts.length * 1e6 + d.min + (d.off ? 5e5 : 0), 0);
  const months = [...new Set(closed.map(d => monthOf(d.day)))], now = monthOf(r.today), month = months.find(m => m < now && sent[m] !== sig(m)) ?? months[0];   // zuerst ein früherer Monat, der noch fehlt
  if (!month) return null;
  const days = closed.filter(d => monthOf(d.day) === month).reverse(), count = sig(month);
  return { month, days, count, id: month + "-" + count, done: sent[month] === count, name: sayDay(days[0].day, "de-DE", { month: "long", year: "numeric" }) };
};
const tableOf = (ctx, r, x) => {
  const date = day => sayDay(day, "de-DE", { weekday: "short", day: "2-digit", month: "2-digit", year: "numeric" }).replace(",", ""), end = x.days[x.days.length - 1].day;
  const total = planOf(ctx).carry + (ctx.state.carry ?? 0) + r.days.filter(d => !d.open && d.day <= end).reduce((n, d) => n + d.diff, 0), month = x.days.reduce((n, d) => n + d.diff, 0);
  const rows = x.days.map(d => [date(d.day), d.parts.map(p => p[3] === 2 ? "Abbau" : clock(p[1], ctx.timeZone) + "-" + clock(p[2], ctx.timeZone) + (p[3] === 1 ? "*" : p[3] === 3 ? "**" : "")).join(" + "), words(d.min), words(target(ctx, d.day)) + (partsOf(d.day).weekday % 6 && holiday(ctx, d.day) ? " (" + holiday(ctx, d.day) + ")" : ""), words(d.diff), d.diff]);
  const last = [["Summe " + x.name, "", words(x.days.reduce((n, d) => n + d.min, 0)), "", words(month), month], ["Stand gesamt", "", "", "", words(total), total]];
  const note = [[1, "* Ende nicht gestempelt; reguläres Arbeitsende eingesetzt"], [3, "** nachgetragen"]].filter(([kind]) => x.days.some(d => d.parts.some(p => p[3] === kind))).map(([, text]) => [text, "", "", "", "", ""]);
  return { title: "Arbeitszeit " + x.name + " (bis " + sayDay(end, "de-DE", { day: "2-digit", month: "2-digit" }) + ")", contentMimeType: "text/csv", textContent: [["Datum", "Zeiten", "Gearbeitet", "Soll", "Zeitkonto", "Zeitkonto (Minuten)"], ...rows, ...last, ...note].map(c => c.join(",")).join("\n") };
};

const say = (text, size, weight, color, m = M, more) => Text(String(text), m, { fontSize: size, fontWeight: weight, color, letterSpacing: 0, maxLines: 1, overflow: TextOverflow.Ellipsis, ...more });
const heroSize = (value, room, most) => [48, 34, 28].find(s => s <= most && [...value].reduce((w, c) => w + (/[a-z .,:]/.test(c) ? 0.52 : 0.6), 0) * s <= room * 0.92) ?? 20;

// Das Bild: drei Frauen im Profil, flach, in gedeckten Tönen. Eigene Zeichnung.
const BODY = "M50 80C51 90 50 96 42 100C26 106 10 112 4 130L112 130C110 114 100 106 84 101C74 98 72 90 72 78Z";
const FACE = "M42 16C34 20 31 28 31 36C31 41 27 46 24 51C23 53 25 55 28 55C27 57 26 58 26 60C26 61 28 62 28 63C27 64 26 65 27 67C28 69 30 69 30 71C29 76 30 82 37 83C43 84 48 82 51 80C52 90 51 95 47 99C54 108 70 108 78 99C72 94 72 86 73 74L78 40L66 14Z";
const HAIR = [
  "M36 22C40 8 58 2 72 8C86 14 90 30 86 46C84 58 80 66 73 74C70 66 66 60 60 57C56 48 54 38 36 22ZM82 12C80 2 92 -4 99 3C106 11 98 23 88 20Z",   // Knoten
  "M37 27C28 20 33 8 43 6C48 -3 62 -6 71 -1C84 -3 94 7 94 18C103 26 102 40 95 47C95 60 84 70 73 70C70 64 65 60 60 57C57 46 52 34 37 27Z",   // Locken
  "M35 23C40 7 58 1 72 8C87 15 90 32 89 48C89 66 96 82 92 102C84 110 70 108 64 100C68 88 64 70 60 57C56 46 52 32 35 23Z",   // lang
];
const WOMEN = [   // von hinten nach vorn: x, Haar, Kleid, Haut, Haarfarbe
  [88, 2, P("#A3A89B", "#5A6056"), P("#D2B4A2", "#A88876"), P("#6E5047", "#4E3A34")],
  [44, 1, P("#C9B2A6", "#74605A"), P("#8C6654", "#75523F"), P("#3B2F2C", "#120E0D")],
  [0, 0, P("#8E6F68", "#8E6F68"), P("#DEC5B5", "#C4A492"), P("#4C3A36", "#3A2B28")],
];
const women = d => WOMEN.forEach(([x, hair, dress, skin, tone]) => d.translate(x, 6, () => {
  d.drawPath({ path: Path(BODY), color: dress });
  d.drawPath({ path: Path(FACE), color: skin });
  d.drawPath({ path: Path(HAIR[hair]), color: tone });
  d.drawPath({ path: Path("M34 42Q38 45 43 42"), color: tone, style: Stroke({ width: 1.6, cap: StrokeCap.Round }) });
}));
const fill = (path, color) => d => d.drawPath({ path: Path(path), color });
const LEAF = "M0 0C-13 -10 -15 -28 0 -44C15 -28 13 -10 0 0Z";
const leaves = d => [[52, 118, 92, WOMEN[0][2]], [146, 118, 82, WOMEN[1][2]], [100, 118, 112, WOMEN[2][2]]].forEach(([x, y, high, color]) => {
  d.drawPath({ path: Path("M" + x + " " + y + "L" + x + " " + (y - high + 30)), color, style: Stroke({ width: 3, cap: StrokeCap.Round }) });
  [[0, high - 40, 0], [-1, high - 58, -48], [1, high - 58, 48], [-1, high - 84, -58], [1, high - 84, 58]].forEach(([, up, turn]) => d.translate(x, y - up, () => d.rotate({ degrees: turn, pivot: Offset(0, 0) }, () => d.drawPath({ path: Path(LEAF), color }))));
});
const hills = d => { d.drawCircle({ color: WOMEN[1][2], radius: 24, center: Offset(134, 34) }); [["M10 118C40 60 70 40 100 62C130 84 160 50 200 58L200 118Z", 0], ["M0 118C50 84 90 82 120 96C150 108 180 92 200 90L200 118Z", 2]].forEach(([p, i]) => fill(p, WOMEN[i][2])(d)); };
const PICTURES = { "Drei Frauen": [women, "Gemälde: drei Frauen im Profil"], "Blätter": [leaves, "Gemälde: Blätter"], "Hügel": [hills, "Gemälde: Hügel mit Sonne"], "Ohne Bild": null };
const painting = (ctx, s, m = M) => { const p = PICTURES[settingsOf(ctx).picture]; return p ? Canvas(m.size(200 * s, 118 * s).semantics({ contentDescription: p[1] }), { viewport: [200, 118] }, d => d.clipRect(0, 0, 200, 118, () => p[0](d))) : null; };

widget = {
  initialState: { log: [], carry: 0, sent: {}, armed: null }, leftOut: { small: ["exportMonth"], wide: ["exportMonth"], tall: ["exportMonth"] }, refreshMinutes: 120,
  settings: {
    from: { title: "Arbeitsbeginn (Mo–Fr)", type: "list", choices: TIMES, default: "09:00" },
    to: { title: "Arbeitsende (Mo–Fr)", type: "list", choices: TIMES, default: "17:00" },
    carry: { title: "Übertrag (Stunden)", type: "number", min: -500, max: 500, step: 0.25, default: 0 },
    land: { title: "Feiertage", type: "list", choices: Object.keys(LANDS), default: "Nur bundesweite" },
    eves: { title: "24. und 31.12. frei", type: "toggle", default: false },
    picture: { title: "Hintergrundbild", type: "list", choices: ["Drei Frauen", "Blätter", "Hügel", "Ohne Bild"], default: "Drei Frauen" },
  },
  timeline(ctx) {
    const { open } = read(ctx), steps = open ? Array.from({ length: 12 }, (_, i) => ({ at: ctx.now + (i + 1) * 60 * MIN, state: {} })) : [];
    const wait = ctx.state.armed ? [{ at: ctx.state.armed.until, state: { armed: null } }] : [], after = ctx.state.armed ? { armed: null } : {};
    return [...wait, ...[...steps, ...midnights(ctx.now)].map(e => ({ ...e, state: after }))].sort((a, b) => a.at - b.at);
  },
  actions: {
    checkIn(ctx) {
      const s = ctx.state, r = read(ctx);
      s.armed = null;
      if (r.open) return;
      s.log = [...r.log, [dayOf(ctx.now, ctx.timeZone), ctx.now, null, 0]];
      while (s.log.length > 600) { const day = s.log[0][0], d = r.days.find(x => x.day === day); s.carry = (s.carry ?? 0) + d.diff; s.log = s.log.filter(e => e[0] !== day); }   // sehr alte Tage gehen in den Übertrag
    },
    checkOut(ctx) {
      const r = read(ctx);
      ctx.state.armed = null;
      if (!r.open) return;
      ctx.state.log = ctx.now - r.open[1] < MIN ? r.log.slice(0, -1) : [...r.log.slice(0, -1), [r.open[0], r.open[1], ctx.now, 0]];   // unter 1 Minute: ein Versehen
    },
    addTime(ctx, a) {   // Nachtragen. Neue Zeiten ersetzen am selben Tag nur, was sie überschneiden
      const s = ctx.state, r = read(ctx), zone = ctx.timeZone, x = parse(a.text, dayOf(ctx.now, zone)), sameDay = e => e[0] === x.day;
      let log = r.log, add = [];
      if (x.kind === "delete") { if (!log.some(sameDay)) throw new Error("An dem Tag steht nichts"); log = log.filter(e => !sameDay(e)); }
      else if (x.kind === "abbau") { if (log.some(e => sameDay(e) && e[2] === null)) throw new Error("Bitte erst auschecken"); log = log.filter(e => !(sameDay(e) && e[3] === 2)); const ms = msAt(x.day, 0, zone); add = [[x.day, ms, ms, 2]]; }
      else {
        add = x.ranges.map(([from, to]) => [x.day, msAt(x.day, from, zone), to === 1440 ? msAt(x.day + 1, 0, zone) : msAt(x.day, to, zone), 3]);
        if (add.some(e => e[2] > ctx.now)) throw new Error("Die Zeit liegt in der Zukunft");
        log = log.filter(e => e[3] === 2 || !add.some(n => e[1] < n[2] && (e[2] ?? ctx.now) > n[1]));
      }
      if (log.length + add.length > 600) throw new Error("Voll");
      s.armed = null;
      s.log = [...log, ...add].sort((p, q) => p[1] - q[1]);
    },
    async exportMonth(ctx, a) {
      const s = ctx.state, r = read(ctx), x = exportOf(ctx, r);
      if (!x || x.done || a.id !== x.id) return;
      try { await connector.call("create_file", tableOf(ctx, r, x)); } catch (e) {
        if (e.confirm === true) { s.armed = { id: x.id, until: ctx.now + 20000 }; return; }
        s.armed = null;
        if (e.declined === true) return;
        throw e;
      }
      s.armed = null;
      s.sent = { ...Object.fromEntries(Object.entries(s.sent ?? {}).slice(-35)), [x.month]: x.count };
    },
  },
  control: ctx => { const r = read(ctx); return r.open ? { title: "Auschecken", value: "Seit " + clock(r.open[1], ctx.timeZone), icon: "stop", action: "checkOut" } : { title: "Einchecken", value: signed(r.sum) + " h", icon: "play", action: "checkIn" }; },
  lockScreen: {
    circular: ctx => { const r = read(ctx), h = Math.trunc(r.sum / 60); return Box(M.fillMaxSize().padding(10).semantics({ contentDescription: "Zeitkonto, " + signed(r.sum) + " Stunden" }), { contentAlignment: Alignment.Center },
      Column({ horizontalAlignment: Alignment.CenterHorizontally }, Icon("clock", M.size(14)), Text((h > 0 ? "+" : h < 0 ? "−" : "") + Math.abs(h) + " h", { fontSize: 14, fontWeight: 700, letterSpacing: 0, maxLines: 1 }))); },
    rectangular: ctx => { const r = read(ctx); return Column(M.fillMaxSize().padding({ horizontal: 18, vertical: 8 }), { verticalArrangement: Arrangement.Center },
      Text("Zeitkonto", { fontSize: 12, letterSpacing: 0, maxLines: 1 }), Text(signed(r.sum) + " h", { fontSize: 18, fontWeight: 700, letterSpacing: 0, maxLines: 1 })); },
  },
  render(ctx) {
    const W = ctx.width, H = ctx.height, f = ctx.size, r = read(ctx), low = f === "wide" && H < 160, E = W < 150 || H < 130 ? 16 : 20, value = signed(r.sum) + " h", big = Math.min(ctx.fontScale, 1.3);
    const button = (name, act, on, m) => Button(m.height(40), { onClick: action(act), enabled: on, shape: CircleShape, colors: ButtonDefaults.buttonColors({ containerColor: K.accent, contentColor: K.onAccent, disabledContainerColor: K.ground, disabledContentColor: K.soft }), contentPadding: PaddingValues({ horizontal: 6 }) }, say(name, W < 320 ? 13 : 15, SemiBold));
    const inB = m => button("Einchecken", "checkIn", !r.open, m), outB = m => button("Auschecken", "checkOut", !!r.open, m), one = m => (r.open ? outB(m) : inB(m));
    const done = r.now ? r.now.min : 0;
    const sz = f === "small" ? 13 : 15, status = r.open
      ? Row({ verticalAlignment: middle }, say("Heute ", sz, Normal, K.soft), Chronometer({ base: ctx.now - r.now.ms, fontSize: sz, fontWeight: SemiBold, color: K.ink }))
      : say(r.now ? "Heute " + hm(done) + " h" : target(ctx, r.today) ? (W < 170 ? "" : "Heute ") + planOf(ctx).text : "Heute frei", sz, Normal, K.soft);
    const pen = IconButton(M.size(20).requiredSize(32), { onClick: action("addTime") }, Icon("edit", M.size(18), { tint: K.ink, contentDescription: "Zeit nachtragen" }));
    const headWords = (room, withStatus, most = 34) => Column({ verticalArrangement: gap(4) }, Row({ verticalAlignment: middle, horizontalArrangement: gap(10) }, say("Zeitkonto", 15, Normal, K.soft), pen), say(value, heroSize(value, room, most), Bold, K.ink), withStatus ? status : null);
    const root = (...c) => Surface({ color: K.ground, contentColor: K.ink }, ...c);
    if (low) {
      const s = Math.min((H - 12) / 118, (W - 2 * E - 130 - 116) / 200);
      return root(Row(M.fillMaxSize().padding({ start: E, end: 16 }), { verticalAlignment: middle, horizontalArrangement: gap(8) }, Box(M.weight(1), headWords(130, false, 28)), s > 0.25 ? painting(ctx, s, M.align(Alignment.Bottom)) : null, one(M.width(108))));
    }
    const listed = f === "tall" || f === "large", both = f === "wide" || f === "large" || (f === "tall" && H >= 360);
    // oben: Stand und Bild. Darunter die ruhige Fläche mit Knöpfen und Tagen
    const side = f === "wide" || f === "large", withStatus = f !== "small" || H >= 190;
    const textH = (withStatus ? 84 : 62) * big, keysH = both && f === "tall" ? 88 : 40;
    const room = side ? Math.max(118, Math.min(170, H * 0.36)) : Math.min(textH + 20 + W * 0.52, H * 0.52);
    const topH = listed ? room : H - 40 - 24;
    const s = side ? Math.min((topH - 12) / 118, (W - E - 150 * Math.min(big, 1.15)) / 200) : f === "small" && withStatus ? Math.min((topH - E - 62 * big) / 118, (W - E - 92 * big) / 200) : Math.min((topH - E - textH - 6) / 118, (W - 8) / 200);
    const top = Box(M.fillMaxWidth().height(topH), s > (f === "small" ? 0.27 : 0.16) ? painting(ctx, s, M.align(Alignment.BottomEnd)) : null, Box(M.padding({ start: E, top: side && H < 190 ? 12 : E }), headWords(side ? 150 : W - 2 * E, withStatus)));
    const keys = Box(M.fillMaxWidth().padding({ horizontal: 16 }), f === "small" ? Row({ horizontalArrangement: gap(8) }, button(W < 165 ? "Ein" : "Kommen", "checkIn", !r.open, M.weight(1)), button(W < 165 ? "Aus" : "Gehen", "checkOut", !!r.open, M.weight(1))) : !both ? one(M.fillMaxWidth()) : f === "tall" ? Column({ verticalArrangement: gap(8) }, inB(M.fillMaxWidth()), outB(M.fillMaxWidth())) : Row({ horizontalArrangement: gap(8) }, inB(M.weight(1)), outB(M.weight(1))));
    if (!listed) return root(Column(top, Column(M.fillMaxWidth().weight(1).background(K.panel), { verticalArrangement: Arrangement.Center }, keys)));
    // die Tage: dokumentierte zuerst, danach die nächsten Arbeitstage
    const bar = f === "large" ? 44 : 0, listH = H - topH - keysH - 28 - 6 - bar, k = Math.max(1, Math.floor(listH / (48 * Math.min(ctx.fontScale, 1.2)))), rows = r.days.slice(0, 25);
    for (let day = r.today + (r.now ? 1 : 0), n = k - rows.length; n > 0; day++) if (partsOf(day).weekday % 6) { rows.push({ day, plan: true }); n--; }
    const free = d => partsOf(d.day).weekday % 6 ? holiday(ctx, d.day) : null;
    const times = d => d.plan ? (free(d) ? (W < 220 ? "Feiertag" : free(d)) : planOf(ctx).text) : d.parts.every(p => p[3] === 2) ? "Abbau" : d.parts.length === 2 && !d.off && W >= 330 ? d.parts.map(p => clock(p[1], ctx.timeZone) + "–" + (p[2] ? clock(p[2], ctx.timeZone) : "jetzt")).join(", ") : clock(d.parts.find(p => p[3] !== 2)[1], ctx.timeZone) + "–" + (d.open ? "jetzt" : clock(d.parts[d.parts.length - 1][2], ctx.timeZone));
    const row = d => Row(M.fillMaxWidth().fillParentMaxHeight(1 / k), { verticalAlignment: middle, horizontalArrangement: gap(8) },
      Column(M.weight(1), { verticalArrangement: gap(4) }, say(W < 220 ? sayDay(d.day, "de-DE", { weekday: "short", day: "numeric" }) : sayDay(d.day, "de-DE"), 13, SemiBold, d.plan ? K.soft : K.ink), say(times(d) + (d.parts?.some(p => p[3] === 1) && W >= 220 ? ", Ende fehlte" : ""), 13, Normal, K.soft)),
      W < 150 ? null : say(d.plan ? (free(d) ? "frei" : "Soll") : d.open ? "läuft" : signed(d.diff), 13, SemiBold, d.plan ? K.soft : K.ink, M, { fontFeatureSettings: "tnum" }));
    const x = bar ? exportOf(ctx, r) : null, armed = x && ctx.state.armed?.id === x.id;
    const head = bar ? Row(M.fillMaxWidth().height(bar).padding({ start: E, end: 16 }), { verticalAlignment: middle }, say(x ? (W < 340 ? sayDay(x.days[0].day, "de-DE", { month: "short", year: "numeric" }) : x.name) : "Arbeitstage", W < 340 ? 13 : 15, SemiBold, K.ink, M.weight(1)),
      x ? OutlinedButton(M.size(124, 32), { onClick: action("exportMonth", { id: x.id }), enabled: !x.done, shape: CircleShape, border: BorderStroke(1, K.line), colors: ButtonDefaults.outlinedButtonColors({ contentColor: K.ink, disabledContentColor: K.soft }), contentPadding: PaddingValues({ horizontal: 4 }) }, say(x.done ? "Exportiert" : armed ? "Nochmal tippen" : "Exportieren", 13, SemiBold)) : null) : null;
    return root(Column(top, Column(M.fillMaxWidth().weight(1).background(K.panel).padding({ top: 6, bottom: 16 }), head,
      LazyColumn(M.weight(1).padding({ horizontal: E }), items(rows, { key: d => d.day }, row)), Spacer(M.height(12)), keys)));
  },
};
