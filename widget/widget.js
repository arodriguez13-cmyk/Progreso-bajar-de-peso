// Mi avance de enero: lo que toca hoy y una barra que suma un disco por cada sesión de fuerza.
const PAGE = "https://claude.ai/artifact/JPDVrRHEGYut2LJmNp7U1i";
const P = (light, dark) => ({ light, dark });
const FULL = { maxWidth: "infinity", maxHeight: "infinity" };
const DAY = 86400000;
const dayAt = (year, month, day) => Date.UTC(year, month - 1, day) / DAY;
const FORMATS = new Map(), formatOf = (locale, options) => { const key = locale + JSON.stringify(options); if (!FORMATS.has(key)) FORMATS.set(key, new Intl.DateTimeFormat(locale, options)); return FORMATS.get(key); };
const dayOf = (when, zone) => {
  const p = {};
  for (const { type, value } of formatOf("en-US", { timeZone: zone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date(when))) p[type] = +value;
  return dayAt(p.year, p.month, p.day);
};
const hourOf = (now, zone) => +formatOf("en-US", { timeZone: zone, hour: "numeric", hourCycle: "h23" }).format(new Date(now));

// El plan: n es el día de enero de 2027. Del 4 al 31 hay 4 semanas iguales.
const KIND = ["A", "bici", "libre", "bici", "B", "paseo", "libre"];
const NAME = { A: "Pesas", B: "Pesas", bici: "Bici", paseo: "Caminar", libre: "Libre" };
const ICON = { A: "barbell", B: "barbell", bici: "bicycle", paseo: "person-simple-walk" };
const WD = ["lun", "mar", "mié", "jue", "vie", "sáb", "dom"];
const WEEK = [{ s: 2, bici: 15, paseo: 20 }, { s: 2, bici: 20, paseo: 20 }, { s: 3, bici: 20, paseo: 25 }, { s: 3, bici: 25, paseo: 30 }];
const kindOf = n => KIND[(n - 4) % 7], weekIx = n => Math.floor((n - 4) / 7);
const PLAN = Array.from({ length: 28 }, (_, i) => i + 4);
const isLift = n => kindOf(n) === "A" || kindOf(n) === "B", isRest = n => kindOf(n) === "libre";
const info = n => (isLift(n) ? WEEK[weekIx(n)].s + " series" : isRest(n) ? "Descansa" : WEEK[weekIx(n)][kindOf(n)] + " minutos");
const dayN = ctx => dayOf(ctx.now, ctx.timeZone) - dayAt(2027, 1, 1) + 1;
const keyOf = n => (n < 4 ? 0 : n > 31 ? 32 : n);   // antes y después del plan hay una sola marca
const cut = (s, n) => s.slice(0, n);

const look = ctx => {
  const n = dayN(ctx), k = keyOf(n), log = ctx.state.log, done = !!log[k];
  const lifts = PLAN.filter(d => isLift(d) && log[d]).length, moves = PLAN.filter(d => !isLift(d) && !isRest(d) && log[d]).length;
  const nextDay = PLAN.find(d => d > n && !isRest(d)), next = nextDay ? "Luego " + NAME[kindOf(nextDay)] : "Último día";
  const h = hourOf(ctx.now, ctx.timeZone), plan = k > 0 && k < 32, late = plan && !done && !isRest(n) && h >= 19;
  const r = { n, k, done, lifts, moves, late, plan, h };
  if (k === 0) return { ...r, label: done ? "Todo listo" : "Plan de enero", title: n === 3 ? "Mañana" : "En " + (4 - n) + " días", sub: "El lunes 4", act: "Todo listo" };
  if (k === 32) return { ...r, label: "Enero terminó", title: lifts + " de 8", sub: done ? "Resumen hecho" : "Haz tu resumen", act: "Resumen" };
  return { ...r, label: done ? "Hecho hoy" : late ? "Aún te toca" : isRest(n) ? "Hoy" : "Hoy te toca", title: NAME[kindOf(n)], sub: done || isRest(n) ? next : isLift(n) ? "Desde las 19 h" : info(n), act: isRest(n) ? "Descansé" : kindOf(n) === "paseo" ? "Lo hice" : "La hice" };
};

// Rosado salmón, como la app, también de noche (un tono más suave). Si falta lo de hoy, el fondo es un salmón más intenso.
const skin = late => late
  ? { ground: P("#FFB0AE", "#DC7270"), ink: P("#5A2422", "#2E0B0B"), gray: P("#5A2422E6", "#2E0B0BE6"), accent: P("#B8323D", "#6E101B"), btn: P("#FFF1F0", "#F9C6C3") }
  : { ground: P("#FFDEDC", "#DC8784"), ink: P("#5F2F30", "#381012"), gray: P("#5F2F30D9", "#381012E6"), accent: P("#D3454F", "#7A1420"), btn: P("#FFAAA8", "#F9C6C3") };

const text = (c, s, font, weight = "regular", o = {}) => Text(String(s), { font, weight, color: weight === "regular" ? c.gray : c.ink, lineLimit: 1, ...o });

// La barra: el disco lleno es una sesión hecha. Se cargan desde el centro, izquierda y derecha.
const barbell = (c, w, h, k) => {
  const dw = Math.round(w * 0.062), stub = Math.round(w * 0.05), grip = w - 8 * dw - 2 * stub - 30, off = { color: c.ink, opacity: 0.2 };
  const disc = (i, right) => RoundedRectangle({ radius: dw * 0.35, width: dw, height: Math.round(h * [1, 0.88, 0.74, 0.6][i]), fill: k > i * 2 + right ? c.accent : off, accentable: true });
  const rod = (width, t) => Capsule({ width, height: t, fill: c.accent });
  return HStack({ spacing: 3, width: w, height: h, label: k + " de 8 discos cargados" },
    rod(stub, 5), [3, 2, 1, 0].map(i => disc(i, 0)), RoundedRectangle({ radius: 6, width: grip, height: Math.round(h * 0.29), fill: c.accent }), [0, 1, 2, 3].map(i => disc(i, 1)), rod(stub, 5));
};

// La ruta: 12 paradas, una por cada bici o paseo, hasta la bandera.
const route = (c, w, k) => {
  const cell = w / 13, off = { color: c.ink, opacity: 0.2 };
  return HStack({ spacing: 0, width: w, height: 48, label: k + " de 12 etapas" }, Array.from({ length: 13 }, (_, i) => VStack({ spacing: 4, width: cell, height: 48 },
    i === k ? Icon("bicycle", { font: 17, weight: "semibold", color: c.ink, width: cell, height: 26 }) : i === 12 ? Icon("flag", { font: 17, style: "fill", color: c.accent, width: cell, height: 26 }) : Spacer({ minLength: 26 }),
    Circle({ width: i ? 14 : 8, height: 14, fill: i && i > k ? off : i ? c.accent : c.ink }))));
};

const button = (c, v, o = {}) => {
  const pill = (label, color, extra) => Text(label, { font: 15, weight: "semibold", color, lineLimit: 1, height: 36, padding: { horizontal: 14 }, clip: "capsule", ...extra, ...o });
  return v.done ? Button({ action: "undo" }, pill("Deshacer", c.ink, { border: { color: { color: c.ink, opacity: 0.3 }, width: 1 } })) : Button({ action: "mark" }, pill(v.act, c.ink, { background: c.btn }));
};

// Todo abre la app al tocarlo, menos los botones de marcar.
const go = node => Link(PAGE, node);
const hero = (c, v, font) => VStack({ align: "leading", spacing: 2, maxWidth: "infinity", frameAlign: "leading" },
  text(c, v.label, 15), text(c, v.title, font, "bold", { contentTransition: "numericText", accentable: true }));

// Los 5 días activos de la semana. Se marca hoy o un día que ya pasó.
const rows = (ctx, c, v) => {
  const first = 4 + 7 * Math.max(0, Math.min(3, weekIx(v.n)));
  return VStack({ spacing: 0, maxWidth: "infinity" }, [0, 1, 3, 4, 5].map(i => {
    const d = first + i, kind = kindOf(d), on = !!ctx.state.log[d], name = NAME[kind];
    return HStack({ spacing: 8, height: 32, maxWidth: "infinity" },
      go(HStack({ spacing: 8, height: 32, maxWidth: "infinity" },
      Icon(ICON[kind], { font: 17, weight: "semibold", color: d === v.n ? c.accent : c.ink, width: 22 }),
      text(c, name, 15, "semibold", { maxWidth: "infinity", frameAlign: "leading" }),
      text(c, WD[i] + " " + d, 13, "regular", { width: 48, frameAlign: "trailing", textAlign: "trailing" }))),
      d <= v.n ? Button({ action: "toggle", args: { day: d } }, Icon(on ? "check-circle" : "circle", { font: 20, style: on ? "fill" : "bold", color: on ? c.accent : c.ink, width: 32, height: 32, frameAlign: "trailing", label: (on ? "Hecho, " : "Sin hacer, ") + name }))
        : text(c, cut(info(d), 2).trim() + (isLift(d) ? " ser." : " min"), 13, "regular", { width: 44, frameAlign: "trailing", textAlign: "trailing" }));
  }));
};
const caption = (c, a, b) => HStack({ spacing: 8, maxWidth: "infinity" }, text(c, a, 13, "semibold", { maxWidth: "infinity", frameAlign: "leading" }), text(c, b, 13, "regular", { fixedSize: true }));
const month = (ctx, c, v) => go(VStack({ spacing: 8, maxWidth: "infinity" },
  Dots({ data: PLAN.map(d => (isRest(d) ? null : ctx.state.log[d] ? 1 : 0)), columns: 14, gap: 0.3, color: c.accent, empty: { color: c.ink, opacity: 0.2 }, ...(v.plan && !isRest(v.n) ? { today: v.n - 4 } : {}), maxWidth: "infinity", height: 42, label: v.lifts + v.moves + " de 20 días activos" }),
  caption(c, "Días activos del mes", v.lifts + v.moves + " de 20")));

const bar = (c, v, w, h) => Link(PAGE, VStack({ spacing: 8, width: w }, barbell(c, w, h, v.lifts), caption(c, "Sesiones de fuerza", v.lifts + " de 8")));
const trip = (c, v, w) => go(VStack({ spacing: 6, width: w }, route(c, w, v.moves), caption(c, "Bici y paseos", v.moves + " de 12")));
const top = (c, v) => HStack({ spacing: 8, align: "center", maxWidth: "infinity" }, go(hero(c, v, 28)), HStack({ margin: { trailing: -4 } }, button(c, v)));

widget = {
  layout: 2,
  initialState: { log: {} },
  refreshMinutes: 720,
  // Cambia a medianoche y a las 19:00, la hora de la fuerza. 21:00 y las mañanas ajustan el aviso.
  timeline(ctx) {
    const d = new Date(ctx.now), out = [];
    for (let i = 0; i < 4; i++) for (const h of [0, 9, 11, 19, 21]) { const at = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, h).getTime() + 1000; if (at > ctx.now) out.push({ at, state: {} }); }
    return out;
  },
  relevantNow(ctx) { const v = look(ctx); return v.plan && !v.done && !isRest(v.n) && (isLift(v.n) ? v.h >= 19 && v.h < 21 : v.h >= 9 && v.h < 11); },
  actions: {
    mark(ctx) { ctx.state.log = { ...ctx.state.log, [keyOf(dayN(ctx))]: 1 }; },
    undo(ctx) { const log = { ...ctx.state.log }; delete log[keyOf(dayN(ctx))]; ctx.state.log = log; },
    toggle(ctx, a) { const log = { ...ctx.state.log }; if (log[a.day]) delete log[a.day]; else log[a.day] = 1; ctx.state.log = log; },
  },
  leftOut: { small: ["toggle"], medium: ["toggle"] },
  lockScreen: {
    circular: ctx => { const v = look(ctx); return Gauge({ value: v.lifts, max: 8, valueLabel: v.lifts + "/8", label: "Sesiones de fuerza", style: "circularCapacity" }); },
    rectangular: ctx => { const v = look(ctx); return VStack({ align: "leading", spacing: 0, maxWidth: "infinity", frameAlign: "leading" },
      Text(v.label, { font: 15, weight: "semibold", lineLimit: 1 }), Text(v.k === 32 ? v.sub : v.title, { font: 15, lineLimit: 1 }), Progress({ value: v.lifts, total: 8, label: v.lifts + " de 8 sesiones" })); },
    inline: ctx => { const v = look(ctx); return Text(v.k === 0 ? "Plan " + v.title.toLowerCase() : v.k === 32 ? "Fuerza " + v.lifts + " de 8" : (v.done ? "Hecho: " : "Hoy: ") + NAME[kindOf(v.n)]); },
  },
  control: ctx => { const v = look(ctx); return { title: "Marcar hoy", value: v.done ? "Hecho" : v.plan ? "Por hacer" : "Fuerza " + v.lifts + "/8", icon: "barbell", action: "mark" }; },
  extraWide: ctx => widget.render(ctx),
  render(ctx) {
    const v = look(ctx), c = skin(v.late), f = ctx.family, W = ctx.width - 40, H = ctx.height - 40;
    const root = { containerBackground: { linear: [c.ground, c.ground] }, tint: c.accent, color: c.ink, design: "rounded", padding: 4, spacing: 0, align: "leading", ...FULL };
    const gap = Spacer({ minLength: 6 });
    if (f === "small") return VStack(root, go(VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "topLeading" }, text(c, v.label, 15), text(c, v.title, 17, "bold", { accentable: true }), gap, barbell(c, W, 34, v.lifts))), Spacer({ minLength: 8 }),
      HStack({ margin: { horizontal: -4, bottom: -4 }, maxWidth: "infinity" }, button(c, v, { maxWidth: "infinity" })));
    if (f === "medium") { const w = 156; return HStack({ ...root, spacing: 16 },
      VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "leading" }, go(VStack({ align: "leading", spacing: 0, ...FULL, frameAlign: "topLeading" }, hero(c, v, 28), text(c, v.sub, 15, "regular", { padding: { top: 2 } }))), gap, HStack({ margin: { leading: -4, bottom: -4 } }, button(c, v, { maxWidth: "infinity" }))),
      Link(PAGE, VStack({ spacing: 4, width: w, maxHeight: "infinity" }, barbell(c, w, 76, v.lifts), Spacer({ minLength: 0 }), caption(c, "Fuerza", v.lifts + " de 8"), caption(c, "Bici y paseo", v.moves + " de 12")))); }
    if (f === "extraWide") { const w = Math.floor((W - 32) / 2); return HStack({ ...root, spacing: 32 },
      VStack({ spacing: 0, width: w, maxHeight: "infinity" }, top(c, v), gap, bar(c, v, w, 96), gap, trip(c, v, w)),
      VStack({ align: "leading", spacing: 0, width: w, maxHeight: "infinity" }, text(c, v.plan ? "Tu semana" : v.k ? "Última semana" : "Primera semana", 17, "semibold"), gap, rows(ctx, c, v), gap, month(ctx, c, v))); }
    if (f === "large") return VStack(root, top(c, v), gap, bar(c, v, W, 54), gap, rows(ctx, c, v));
    return VStack(root, top(c, v), gap, bar(c, v, W, 74), gap, rows(ctx, c, v), gap, trip(c, v, W), gap, month(ctx, c, v));
  },
};
