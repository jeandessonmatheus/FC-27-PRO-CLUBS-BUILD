// FC 27 Build AI: application shell and screens.
// The build engine, rule pack, Supabase sync and a few inner screens live in the
// bundle inside index.html, which hands them over through createApp(core).
import { PLAYER_PHOTOS, STADIUM_PHOTO } from "./photos.js";

const KEYS = {
  favorites: "fc27.favorites.v1",
  history: "fc27.history.v1",
  seen: "fc27.notices.v1",
};
const HISTORY_LIMIT = 30;
const PAGE_SIZE = 24;
const FOCUS_LIMIT = 3;

// Page id -> URL slug. The URL only changes after "#", so no server rewrite is needed.
const ROUTES = {
  home: "inicio",
  players: "jogadores",
  ready: "builds-prontas",
  scratch: "do-zero",
  result: "build",
  saved: "meus-builds",
  favorites: "favoritos",
  compare: "comparar",
  history: "historico",
  pro: "seu-pro",
  team: "time",
  settings: "configuracoes",
  data: "dados",
};
const pageFromHash = () => {
  const slug = /^#\/([a-z-]+)/.exec(location.hash)?.[1];
  return Object.keys(ROUTES).find((id) => ROUTES[id] === slug) ?? null;
};

const readJson = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const isBuild = (b) =>
  !!b &&
  typeof b.id === "string" &&
  typeof b.createdAt === "string" &&
  Array.isArray(b.attributes) &&
  Array.isArray(b.playstyles) &&
  typeof b.budget === "number" &&
  typeof b.player?.name === "string" &&
  typeof b.archetype?.name === "string" &&
  typeof b.scores?.total === "number" &&
  typeof b.validation?.status === "string";
const cleanFavorites = (f) => ({
  players: Array.isArray(f?.players)
    ? f.players.filter((id) => typeof id === "string")
    : [],
  builds: Array.isArray(f?.builds) ? f.builds.filter(isBuild) : [],
});
const cleanHistory = (list) =>
  Array.isArray(list)
    ? list.filter((e) => typeof e?.at === "string" && isBuild(e.build))
    : [];
const uniqueById = (list) => [...new Map(list.map((x) => [x.id, x])).values()];

export function createApp(core) {
  const { React } = core;
  const { useState, useEffect, useMemo, useRef } = React;
  const h = React.createElement;

  const useT = () => {
    const { t } = core.useI18n();
    return (pt, en, es) => t({ pt, en, es });
  };

  /* ---------- Icons and artwork ---------- */

  // Lucide icons (ISC license), each flattened to one path.
  const ICONS = {
    home: "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
    star: "M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z",
    heart: "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5",
    scale: "M0 0m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM0 0m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1ZM7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2",
    clock: "M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2",
    gear: "M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915M9 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
    team: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M16 3.128a4 4 0 0 1 0 7.744M22 21v-2a4 4 0 0 0-3-3.87M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0",
    search: "M0 0m21 21-4.34-4.34M3 11a8 8 0 1 0 16 0a8 8 0 1 0 -16 0",
    arrow: "M5 12h14M0 0m12 5 7 7-7 7",
    bell: "M10.268 21a2 2 0 0 0 3.464 0M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326",
    user: "M7 8a5 5 0 1 0 10 0a5 5 0 1 0 -10 0M20 21a8 8 0 0 0-16 0",
    chart: "M3 3v16a2 2 0 0 0 2 2h16M18 17V9M13 17V5M8 17v-3",
    info: "M2 12a10 10 0 1 0 20 0a10 10 0 1 0 -20 0M12 16v-4M12 8h.01",
    check: "M20 6 9 17l-5-5",
    copy: "M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-10a2 2 0 0 1 2 -2zM4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2",
    trash: "M10 11v6M14 11v6M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
    close: "M18 6 6 18M0 0m6 6 12 12",
    swap: "M8 3 4 7l4 4M4 7h16M0 0m16 21 4-4-4-4M20 17H4",
    pencil: "M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497zM0 0m15 5 4 4",
    camera: "M13.997 4a2 2 0 0 1 1.76 1.05l.486.9A2 2 0 0 0 18.003 7H20a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h1.997a2 2 0 0 0 1.759-1.048l.489-.904A2 2 0 0 1 10.004 4zM9 13a3 3 0 1 0 6 0a3 3 0 1 0 -6 0",
    shield: "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM0 0m9 12 2 2 4-4",
  };
  function Icon({ name, size = 20, fill = false }) {
    return h(
      "svg",
      {
        width: size,
        height: size,
        viewBox: "0 0 24 24",
        fill: fill ? "currentColor" : "none",
        stroke: "currentColor",
        strokeWidth: 2,
        strokeLinecap: "round",
        strokeLinejoin: "round",
        "aria-hidden": true,
        className: "ico",
      },
      h("path", { d: ICONS[name] }),
    );
  }
  const Crown = ({ size = 20 }) =>
    h(
      "svg",
      { width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": true, className: "crown" },
      h("path", {
        fill: "currentColor",
        d: "M3 8.500 7.500 12 12 4.500 16.500 12 21 8.500 19.200 18H4.800zM5 19.500h14v1.800H5z",
      }),
    );
  function Logo() {
    return h(
      "span",
      { className: "logo", role: "img", "aria-label": "FC 27 Build AI" },
      h(Crown, { size: 26 }),
      h("span", { className: "logo-main" }, "FC", h("b", null, "27")),
      h("span", { className: "logo-sub" }, "Build ", h("b", null, "AI")),
    );
  }

  const group = (player) => core.positionGroup(player?.positions?.[0]);
  const initials = (name = "") =>
    name
      .split(/\s+/)
      .filter((w) => /^\p{L}/u.test(w))
      .map((w) => w[0])
      .slice(0, 2)
      .join("")
      .toUpperCase();
  // The name is always written next to the photo, so the image itself is decorative.
  function PlayerPhoto({ player, eager }) {
    const photo = PLAYER_PHOTOS[player?.id];
    const [broken, setBroken] = useState(null);
    if (!photo || broken === photo.src)
      return h("span", { className: "photo photo-none", "aria-hidden": true }, initials(player?.name));
    return h("img", {
      className: "photo",
      src: photo.src,
      alt: "",
      width: 480,
      height: 720,
      loading: eager ? "eager" : "lazy",
      decoding: "async",
      style: { objectPosition: photo.position },
      onError: () => setBroken(photo.src),
    });
  }
  const PosTag = ({ position }) =>
    position ? h("span", { className: "pos-tag" }, core.positionLabel(position)) : null;

  /* ---------- Small building blocks ---------- */

  const Btn = ({ kind = "primary", icon, iconEnd, className = "", children, ...rest }) =>
    h(
      "button",
      { type: "button", className: `btn btn-${kind} ${className}`, ...rest },
      icon && h(Icon, { name: icon, size: 18 }),
      children,
      iconEnd && h(Icon, { name: iconEnd, size: 18 }),
    );
  const Panel = ({ title, icon, action, children, className = "", ...rest }) =>
    h(
      "section",
      { className: `panel ${className}`, ...rest },
      title &&
        h(
          "div",
          { className: "panel-head" },
          h("h2", null, icon, title),
          action,
        ),
      children,
    );
  const Empty = ({ icon, title, text, children }) =>
    h(
      "div",
      { className: "panel empty" },
      h("span", { className: "empty-icon" }, h(Icon, { name: icon, size: 30, fill: false })),
      h("h2", null, title),
      h("p", null, text),
      children && h("div", { className: "row center" }, children),
    );
  const Chips = ({ label, options, value, onChange }) =>
    h(
      "div",
      { className: "chips", role: "group", "aria-label": label },
      options.map(([id, text]) =>
        h(
          "button",
          {
            key: id,
            type: "button",
            className: "chip",
            "aria-pressed": Array.isArray(value) ? value.includes(id) : value === id,
            onClick: () => onChange(id),
          },
          text,
        ),
      ),
    );
  const Fact = ({ label, children, sub }) =>
    h(
      "div",
      { className: "fact" },
      h("dt", null, label),
      h("dd", null, children),
      sub && h("small", null, sub),
    );
  const FavButton = ({ on, onClick, name }) => {
    const T = useT();
    return h(
      "button",
      {
        type: "button",
        className: "fav",
        "aria-pressed": on,
        "aria-label": T(
          `Favoritar ${name}`,
          `Add ${name} to favorites`,
          `Marcar ${name} como favorito`,
        ),
        onClick,
      },
      h(Icon, { name: "heart", size: 20, fill: on }),
    );
  };

  function ConfirmDialog({ ask, onClose }) {
    const T = useT();
    const ref = useRef(null);
    useEffect(() => {
      if (ask && !ref.current.open) ref.current.showModal();
      if (!ask && ref.current.open) ref.current.close();
    }, [ask]);
    return h(
      "dialog",
      { ref, className: "dialog", onClose, "aria-labelledby": "dialog-title" },
      h("h2", { id: "dialog-title" }, ask?.title),
      h("p", null, ask?.text),
      h(
        "div",
        { className: "row end" },
        h(Btn, { kind: "ghost", onClick: onClose }, T("Cancelar", "Cancel", "Cancelar")),
        h(
          Btn,
          {
            kind: "danger",
            onClick: () => {
              ask.run();
              onClose();
            },
          },
          ask?.ok,
        ),
      ),
    );
  }

  /* ---------- Data helpers ---------- */

  const topTraits = (player, count) =>
    Object.entries(player.traits)
      .filter(([id, v]) => typeof v === "number" && id in core.traitNames)
      .sort((a, b) => b[1] - a[1])
      .slice(0, count)
      .map(([id, value]) => ({ id, value, name: core.traitNames[id] }));
  const styleOf = (player) =>
    topTraits(player, 2)
      .map((x) => x.name)
      .join(" · ");
  const buildName = (b) => b.archetype.namePt || b.archetype.name;
  const scoreOf = (b) => b.scores.total.toFixed(1);
  const isCopy = (b) => b.id.includes("-copy-");
  const searchPlayers = (players, query) => {
    const q = core.normalize(query.trim());
    if (!q) return players;
    return players.filter(
      (p) =>
        core.normalize(p.name).includes(q) ||
        core.normalize(`${p.nationality ?? ""} ${core.nationality(p.nationality) ?? ""}`).includes(q) ||
        topTraits(p, 3).some((x) => core.normalize(x.name).includes(q)),
    );
  };

  function useStored(key, clean) {
    const [value, setValue] = useState(() => clean(readJson(key, null)));
    const update = (change) =>
      setValue((old) => {
        const next = change(old);
        try {
          localStorage.setItem(key, JSON.stringify(next));
        } catch (error) {
          console.warn("[fc27] could not store", key, error);
        }
        return next;
      });
    return [value, update];
  }

  function useRouting(page, setPage, onStart) {
    const started = useRef(false);
    useEffect(() => {
      const first = pageFromHash();
      if (first) onStart(first);
      const sync = () => setPage(pageFromHash() ?? "home");
      addEventListener("popstate", sync);
      return () => removeEventListener("popstate", sync);
    }, []);
    useEffect(() => {
      // Never touch the URL on load: Supabase reads the login token from it.
      if (!started.current) {
        started.current = true;
        return;
      }
      if (pageFromHash() !== page) history.pushState(null, "", `#/${ROUTES[page]}`);
      scrollTo({ top: 0 });
    }, [page]);
  }

  /* ---------- Shell ---------- */

  const navItems = (T) => [
    ["home", "home", T("Início", "Home", "Inicio")],
    ["saved", "star", T("Meus Builds", "My Builds", "Mis Builds")],
    ["favorites", "heart", T("Favoritos", "Favorites", "Favoritos")],
    ["compare", "scale", T("Comparar", "Compare", "Comparar")],
    ["history", "clock", T("Histórico", "History", "Historial")],
    ["team", "team", T("Time", "Team", "Equipo")],
    ["settings", "gear", T("Configurações", "Settings", "Ajustes")],
  ];
  const PARENT = {
    players: "home",
    ready: "home",
    scratch: "home",
    result: "home",
    pro: "home",
    data: "settings",
  };
  const NavButton = ({ app, id, icon, label, name }) =>
    h(
      "button",
      {
        type: "button",
        "aria-label": name,
        "aria-current": (PARENT[app.page] ?? app.page) === id ? "page" : undefined,
        onClick: () => app.go(id),
      },
      h(Icon, { name: icon, size: 22 }),
      h("span", null, label),
    );

  function Sidebar({ app }) {
    const T = useT();
    return h(
      "aside",
      { className: "side" },
      h(Logo),
      h(
        "nav",
        { "aria-label": T("Navegação principal", "Main navigation", "Navegación principal") },
        navItems(T).map(([id, icon, label]) => h(NavButton, { key: id, app, id, icon, label })),
      ),
      h(
        "div",
        { className: "gold-card" },
        h(Crown, { size: 28 }),
        h("strong", null, T("Seu Pro", "Your Pro", "Tu Pro")),
        h(
          "p",
          null,
          T("Nível", "Level", "Nivel"),
          ` ${app.level} · ${app.points} `,
          T("pontos", "points", "puntos"),
        ),
        h(
          Btn,
          { kind: "gold", iconEnd: "arrow", onClick: () => app.go("pro") },
          T("Gerenciar", "Manage", "Gestionar"),
        ),
      ),
    );
  }

  function BottomNav({ app }) {
    const T = useT();
    const ids = ["home", "saved", "compare", "history", "settings"];
    return h(
      "nav",
      {
        className: "tabs",
        "aria-label": T("Navegação principal", "Main navigation", "Navegación principal"),
      },
      navItems(T)
        .filter(([id]) => ids.includes(id))
        .map(([id, icon, label]) =>
          h(NavButton, {
            key: id,
            app,
            id,
            icon,
            name: label,
            label:
              id === "saved"
                ? "Builds"
                : id === "settings"
                  ? T("Config.", "Settings", "Ajustes")
                  : label,
          }),
        ),
    );
  }

  function Notices({ app }) {
    const T = useT();
    const [open, setOpen] = useState(false);
    const ref = useRef(null);
    const { pack, cloud } = app.state;
    const stamp = `${pack.id}@${pack.version}`;
    const [seen, setSeen] = useStored(KEYS.seen, (v) => (typeof v === "string" ? v : ""));
    useEffect(() => {
      if (!open) return;
      const close = (e) => {
        if (e.type === "keydown" ? e.key === "Escape" : !ref.current?.contains(e.target))
          setOpen(false);
      };
      addEventListener("pointerdown", close);
      addEventListener("keydown", close);
      return () => {
        removeEventListener("pointerdown", close);
        removeEventListener("keydown", close);
      };
    }, [open]);
    const failed = cloud.status === "error";
    const fresh = seen !== stamp || failed;
    return h(
      "div",
      { className: "notices", ref },
      h(
        "button",
        {
          type: "button",
          className: "round",
          "aria-expanded": open,
          "aria-label": fresh
            ? T("Notificações, há novidades", "Notifications, something new", "Notificaciones, hay novedades")
            : T("Notificações", "Notifications", "Notificaciones"),
          onClick: () => {
            setOpen(!open);
            setSeen(() => stamp);
          },
        },
        h(Icon, { name: "bell", size: 22, fill: true }),
        fresh && h("i", { className: "dot" }),
      ),
      open &&
        h(
          "div",
          { className: "popover" },
          h("h2", null, T("Notificações", "Notifications", "Notificaciones")),
          h(
            "ul",
            null,
            h(
              "li",
              null,
              h("b", null, T("Base de regras ativa", "Active rule set", "Base de reglas activa")),
              h("span", null, `${pack.name}, v${pack.version}`),
              pack.provenance.verifiedAt &&
                h(
                  "span",
                  null,
                  T("Conferida em", "Checked on", "Revisada el"),
                  ` ${pack.provenance.verifiedAt}`,
                ),
            ),
            cloud.enabled &&
              h(
                "li",
                { className: failed ? "bad" : "" },
                h("b", null, T("Sincronização", "Sync", "Sincronización")),
                h(
                  "span",
                  null,
                  cloud.message ??
                    (cloud.email
                      ? T("Builds sincronizadas com sua conta.", "Builds synced with your account.", "Builds sincronizadas con tu cuenta.")
                      : T(
                          "Você não entrou na conta: as builds ficam só neste navegador.",
                          "You are signed out: builds stay in this browser only.",
                          "No has iniciado sesión: las builds quedan solo en este navegador.",
                        )),
                ),
              ),
          ),
        ),
    );
  }

  function TopBar({ app }) {
    const T = useT();
    const { email } = app.state.cloud;
    return h(
      "div",
      { className: "topbar" },
      h(
        "button",
        { type: "button", className: "brand", onClick: () => app.go("home"), "aria-label": T("Ir para o início", "Go to home", "Ir al inicio") },
        h(Logo),
      ),
      h(
        "button",
        { type: "button", className: "gold-chip", onClick: () => app.go("pro") },
        h(Crown, { size: 18 }),
        `${T("Nível", "Level", "Nivel")} ${app.level}`,
      ),
      h(
        "button",
        {
          type: "button",
          className: "round only-mobile",
          "aria-label": T("Favoritos", "Favorites", "Favoritos"),
          onClick: () => app.go("favorites"),
        },
        h(Icon, { name: "heart", size: 21, fill: true }),
      ),
      h(Notices, { app }),
      h(
        "button",
        {
          type: "button",
          className: "avatar",
          title: email ?? undefined,
          "aria-label": email
            ? T(`Sua conta: ${email}`, `Your account: ${email}`, `Tu cuenta: ${email}`)
            : T("Entrar na conta", "Sign in", "Iniciar sesión"),
          onClick: () => app.go("settings"),
        },
        email ? email.slice(0, 2).toUpperCase() : h(Icon, { name: "user", size: 20 }),
      ),
    );
  }

  const PageHero = ({ title, text }) =>
    h(
      "div",
      { className: "page-title" },
      h("h1", null, title),
      text && h("p", null, text),
    );

  /* ---------- Home ---------- */

  function SearchBox({ app, query, onQuery, onSubmit, suggest }) {
    const T = useT();
    const matches = useMemo(
      () => (suggest && query.trim() ? searchPlayers(app.state.players, query).slice(0, 5) : []),
      [suggest, query, app.state.players],
    );
    return h(
      "form",
      {
        className: "search",
        role: "search",
        onSubmit: (e) => {
          e.preventDefault();
          onSubmit?.();
        },
      },
      h(Icon, { name: "search", size: 22 }),
      h(
        "label",
        { htmlFor: "player-search", className: "sr-only" },
        T("Pesquisar jogador", "Search player", "Buscar jugador"),
      ),
      h("input", {
        id: "player-search",
        type: "search",
        autoComplete: "off",
        enterKeyHint: "search",
        value: query,
        onChange: (e) => onQuery(e.target.value),
        placeholder: T(
          "Buscar jogador ou estilo de jogo",
          "Search a player or play style",
          "Buscar jugador o estilo de juego",
        ),
      }),
      h(
        "button",
        { type: "submit", className: "btn btn-primary" },
        h("span", null, T("Buscar", "Search", "Buscar")),
        h(Icon, { name: "arrow", size: 20 }),
      ),
      suggest &&
        query.trim() &&
        h(
          "ul",
          { className: "suggest", "aria-label": T("Sugestões", "Suggestions", "Sugerencias") },
          matches.map((p) =>
            h(
              "li",
              { key: p.id },
              h(
                "button",
                {
                  type: "button",
                  onClick: () => {
                    app.state.setSelected(p);
                    app.search("");
                    app.go("players");
                  },
                },
                h("span", { className: "thumb" }, h(PlayerPhoto, { player: p })),
                h("span", null, h("b", null, p.name), h("small", null, styleOf(p))),
              ),
            ),
          ),
          h(
            "li",
            { key: "more" },
            h(
              "button",
              { type: "submit", className: "suggest-more" },
              matches.length
                ? T("Ver todos os resultados", "See all results", "Ver todos los resultados")
                : T("Buscar na internet", "Search the internet", "Buscar en internet"),
              h(Icon, { name: "arrow", size: 18 }),
            ),
          ),
        ),
    );
  }

  function ModeCards({ app }) {
    const T = useT();
    const modes = [
      [
        "players",
        "blue",
        "user",
        T("Por Jogador", "By Player", "Por Jugador"),
        T(
          "Escolha seu jogador favorito e encontre a melhor build.",
          "Pick your favorite player and find the best build.",
          "Elige tu jugador favorito y encuentra la mejor build.",
        ),
      ],
      [
        "ready",
        "purple",
        "shield",
        T("Build Pronta", "Ready Build", "Build Lista"),
        T(
          "Explore os arquétipos e veja quem inspira cada um.",
          "Explore archetypes and see who inspires each one.",
          "Explora los arquetipos y mira quién inspira cada uno.",
        ),
      ],
      [
        "scratch",
        "pink",
        "pencil",
        T("Do Zero", "From Scratch", "Desde Cero"),
        T(
          "Monte sua build do seu jeito, do início ao fim.",
          "Make the build your own way, start to finish.",
          "Crea tu build a tu manera, de principio a fin.",
        ),
      ],
    ];
    return h(
      "div",
      { className: "modes" },
      modes.map(([id, tone, icon, title, text]) =>
        h(
          "button",
          { key: id, type: "button", className: `mode mode-${tone}`, onClick: () => app.go(id) },
          h("span", { className: "mode-art" }, h(Icon, { name: icon, size: 34 })),
          h("span", { className: "mode-text" }, h("b", null, title), h("span", null, text)),
          h("span", { className: "mode-go" }, h(Icon, { name: "arrow", size: 18 })),
        ),
      ),
    );
  }

  function PlayerBuildCard({ app, player, first }) {
    const T = useT();
    return h(
      "article",
      { className: `featured tone-${group(player)}` },
      h(
        "div",
        { className: "featured-art" },
        first &&
          h(
            "span",
            { className: "ribbon" },
            h(Crown, { size: 16 }),
            T("Destaque", "Featured", "Destacado"),
          ),
        h(PlayerPhoto, { player }),
        h(PosTag, { position: player.positions[0] }),
      ),
      h(
        "div",
        { className: "featured-body" },
        h("h3", null, player.name),
        h("p", null, styleOf(player)),
        h(
          "ul",
          {
            className: "stats",
            title: T(
              "Perfil estimado do jogador, não é dado oficial",
              "Estimated player profile, not official data",
              "Perfil estimado del jugador, no es un dato oficial",
            ),
          },
          topTraits(player, 3).map((x) =>
            h("li", { key: x.id }, x.name, " ", h("b", null, Math.round(x.value))),
          ),
        ),
        h(
          Btn,
          {
            iconEnd: "arrow",
            disabled: app.state.busy,
            onClick: () => app.generate(player),
            "aria-label": T(`Ver build de ${player.name}`, `See ${player.name} build`, `Ver build de ${player.name}`),
          },
          T("Ver Build", "See Build", "Ver Build"),
        ),
      ),
      h(FavButton, {
        name: player.name,
        on: app.isFavPlayer(player.id),
        onClick: () => app.toggleFavPlayer(player),
      }),
    );
  }

  function BaseCard({ app }) {
    const T = useT();
    const p = app.state.selected;
    if (!p) return null;
    return h(
      Panel,
      {
        title: T("Sua Base Selecionada", "Your Selected Base", "Tu Base Seleccionada"),
        icon: h(Icon, { name: "chart" }),
        action: h(
          Btn,
          { kind: "soft", className: "btn-sm", onClick: () => app.go("players") },
          T("Alterar Base", "Change Base", "Cambiar Base"),
        ),
      },
      h("p", { className: "base-name" }, p.name, " ", h(core.PlayerBadge, { player: p })),
      h(PlayerFacts, { player: p }),
      h(
        Btn,
        {
          className: "wide",
          iconEnd: "arrow",
          disabled: app.state.busy,
          onClick: () => app.generate(p),
        },
        T("Gerar build com esta base", "Build from this base", "Crear build con esta base"),
      ),
    );
  }
  function PlayerFacts({ player }) {
    const T = useT();
    return h(
      "dl",
      { className: "facts" },
      h(Fact, { label: T("Origem", "Origin", "Origen") }, core.nationality(player.nationality) ?? "—"),
      h(
        Fact,
        { label: T("Posições", "Positions", "Posiciones") },
        player.positions.map((x) => core.positionLabel(x)).join(" / "),
      ),
      h(Fact, { label: T("Pé", "Foot", "Pie") }, footName(T, player.preferredFoot)),
    );
  }
  const footName = (T, foot) =>
    foot === "left" ? T("Esquerdo", "Left", "Izquierdo") : T("Direito", "Right", "Derecho");

  function LevelSelect({ app, id = "level" }) {
    const T = useT();
    return h(
      "label",
      { className: "field", htmlFor: id },
      T("Nível do Pro", "Pro level", "Nivel del Pro"),
      h(
        "select",
        {
          id,
          value: app.level,
          onChange: (e) => app.state.setLevel(Number(e.target.value)),
        },
        app.state.pack.levels.map((l) =>
          h("option", { key: l.level, value: l.level }, l.level),
        ),
      ),
    );
  }
  const RulesNote = () => {
    const T = useT();
    return h(
      "p",
      { className: "note" },
      h(Icon, { name: "info", size: 18 }),
      T(
        "Nível e pontos vêm da base de regras ativa e não representam regras oficiais do EA FC 27.",
        "Level and points come from the active rule set and are not official EA FC 27 rules.",
        "El nivel y los puntos vienen de la base de reglas activa y no son reglas oficiales de EA FC 27.",
      ),
    );
  };
  function ProCard({ app }) {
    const T = useT();
    return h(
      Panel,
      {
        title: T("Seu Pro", "Your Pro", "Tu Pro"),
        icon: h(Crown, { size: 24 }),
        action: h(
          Btn,
          { kind: "gold", className: "btn-sm", onClick: () => app.go("pro") },
          T("Gerenciar", "Manage", "Gestionar"),
        ),
      },
      h(
        "div",
        { className: "pro-tiles" },
        h(
          "div",
          { className: "pro-tile" },
          h(LevelSelect, { app }),
          h(
            "small",
            null,
            app.level === app.maxLevel
              ? T("Máximo oficial", "Official max", "Máximo oficial")
              : `${T("Máximo", "Max", "Máximo")}: ${app.maxLevel}`,
          ),
        ),
        h(
          "div",
          { className: "pro-tile" },
          h("span", { className: "field" }, T("Pontos Disponíveis", "Available Points", "Puntos Disponibles")),
          h("strong", null, app.points),
        ),
      ),
      h(RulesNote),
    );
  }

  function HomeHero({ app, query, setQuery }) {
    const T = useT();
    return h(
      "div",
      { className: "home-hero" },
      h(
        "div",
        { className: "home-copy" },
        h(
          "h1",
          null,
          T("Monte seu", "Build your", "Crea tu"),
          h("br"),
          "FC 27 ",
          h("em", null, "Pro!"),
        ),
        h(
          "p",
          null,
          T(
            "Crie a build perfeita com a ajuda da nossa IA ou escolha entre os melhores jogadores.",
            "Create the perfect build with our AI or pick from the best players.",
            "Crea la build perfecta con nuestra IA o elige entre los mejores jugadores.",
          ),
        ),
      ),
      h(
        "div",
        { className: "lineup", "aria-hidden": true },
        ["neymar", "messi", "cristiano-ronaldo"].map((id) =>
          h("span", { key: id }, h(PlayerPhoto, { player: { id }, eager: true })),
        ),
      ),
      h(SearchBox, {
        app,
        query,
        onQuery: setQuery,
        suggest: true,
        onSubmit: () => {
          app.search(query);
          app.go("players");
        },
      }),
    );
  }
  function HomePage({ app }) {
    const T = useT();
    return h(
      React.Fragment,
      null,
      h(ModeCards, { app }),
      h(
        "div",
        { className: "section-head" },
        h(
          "div",
          null,
          h("h2", null, h(Icon, { name: "star", size: 24, fill: true }), T("Builds Recomendadas", "Recommended Builds", "Builds Recomendadas")),
          h(
            "p",
            null,
            T(
              "Toque e a build é calculada para o nível do seu Pro.",
              "Tap and the build is calculated for your Pro level.",
              "Toca y la build se calcula para el nivel de tu Pro.",
            ),
          ),
        ),
        h(
          Btn,
          { kind: "ghost", className: "btn-sm", iconEnd: "arrow", onClick: () => app.go("players") },
          T("Ver todas", "See all", "Ver todas"),
        ),
      ),
      h(
        "div",
        { className: "grid-2" },
        app.state.players
          .slice(0, 4)
          .map((p, i) => h(PlayerBuildCard, { key: p.id, app, player: p, first: i === 0 })),
      ),
      h("div", { className: "grid-2" }, h(BaseCard, { app }), h(ProCard, { app })),
      h(
        "p",
        { className: "legal" },
        T(
          "Companheiro não oficial de EA FC 27 Clubs.",
          "Unofficial EA FC 27 Clubs companion.",
          "Acompañante no oficial de EA FC 27 Clubs.",
        ),
        ` ${T("Base ativa", "Active rule set", "Base activa")}: ${app.state.pack.name}, v${app.state.pack.version}. `,
        h(
          "button",
          { type: "button", className: "link", onClick: () => app.go("settings") },
          T("Créditos das fotos", "Photo credits", "Créditos de las fotos"),
        ),
      ),
    );
  }

  /* ---------- By player ---------- */

  const groupOptions = (T) => [
    ["all", T("Todos", "All", "Todos")],
    ["gk", T("Goleiro", "Goalkeeper", "Portero")],
    ["def", T("Defesa", "Defense", "Defensa")],
    ["mid", T("Meio", "Midfield", "Medio")],
    ["att", T("Ataque", "Attack", "Ataque")],
  ];
  const eraOptions = (T) => [
    ["all", T("Todas as épocas", "All eras", "Todas las épocas")],
    ["lenda", T("Lendas", "Legends", "Leyendas")],
    ["atual", T("Atuais", "Current", "Actuales")],
  ];

  function PlayerCard({ app, player }) {
    return h(
      "li",
      { className: `player tone-${group(player)}` },
      h(
        "button",
        {
          type: "button",
          className: "player-pick",
          "aria-pressed": app.state.selected?.id === player.id,
          onClick: () => app.state.setSelected(player),
        },
        h("span", { className: "player-art" }, h(PlayerPhoto, { player })),
        h(
          "span",
          { className: "player-text" },
          h("b", null, player.name),
          h(
            "small",
            null,
            player.positions.map((x) => core.positionLabel(x)).join(" / "),
            player.nationality ? ` · ${core.nationality(player.nationality)}` : "",
          ),
          h("small", null, styleOf(player)),
        ),
      ),
      h(FavButton, {
        name: player.name,
        on: app.isFavPlayer(player.id),
        onClick: () => app.toggleFavPlayer(player),
      }),
    );
  }

  function BuilderPanel({ app, player }) {
    const T = useT();
    const { pack, busy } = app.state;
    const [position, setPosition] = useState("");
    const [archetype, setArchetype] = useState("");
    const [foot, setFoot] = useState(player.preferredFoot);
    const [focus, setFocus] = useState([]);
    const positions = player.positions.filter((id) => pack.positions.some((x) => x.id === id));
    const archetypes = pack.archetypes.filter((a) => position && a.positions.includes(position));
    const styles = core.focusOptions(player).filter((f) => f.id !== "balanced");
    return h(
      Panel,
      { title: player.name, icon: h(Icon, { name: "pencil" }), id: "builder", className: "builder" },
      h(core.PlayerBadge, { player }),
      h(PlayerFacts, { player }),
      h(
        "div",
        { className: "bars" },
        topTraits(player, 5).map((x) =>
          h(
            "div",
            { key: x.id },
            h("span", null, x.name),
            h("b", null, Math.round(x.value)),
            h("i", { style: { "--v": `${x.value}%` } }),
          ),
        ),
      ),
      h(
        "div",
        { className: "fields" },
        h(
          "label",
          { className: "field" },
          T("Posição", "Position", "Posición"),
          h(
            "select",
            {
              value: position,
              onChange: (e) => {
                setPosition(e.target.value);
                setArchetype("");
              },
            },
            h("option", { value: "" }, T("Automática", "Automatic", "Automática")),
            positions.map((id) => h("option", { key: id, value: id }, core.positionLabel(id))),
          ),
        ),
        h(
          "label",
          { className: "field" },
          T("Arquétipo", "Archetype", "Arquetipo"),
          h(
            "select",
            {
              value: archetype,
              disabled: !position,
              onChange: (e) => setArchetype(e.target.value),
            },
            h("option", { value: "" }, T("Automático", "Automatic", "Automático")),
            archetypes.map((a) =>
              h("option", { key: a.id, value: a.id }, core.archetypeLabel(a.name, a.namePt)),
            ),
          ),
        ),
        h(
          "label",
          { className: "field" },
          T("Pé dominante", "Strong foot", "Pie dominante"),
          h(
            "select",
            { value: foot, onChange: (e) => setFoot(e.target.value) },
            h("option", { value: "right" }, footName(T, "right")),
            h("option", { value: "left" }, footName(T, "left")),
          ),
        ),
        h(LevelSelect, { app, id: "builder-level" }),
      ),
      h(
        "p",
        { className: "field" },
        T(
          `Estilo de jogo (até ${FOCUS_LIMIT}, opcional)`,
          `Play style (up to ${FOCUS_LIMIT}, optional)`,
          `Estilo de juego (hasta ${FOCUS_LIMIT}, opcional)`,
        ),
      ),
      h(Chips, {
        label: T("Estilo de jogo", "Play style", "Estilo de juego"),
        value: focus,
        options: styles.map((f) => [f.id, f.label.replace("Foco em ", "")]),
        onChange: (id) =>
          setFocus((old) =>
            old.includes(id) ? old.filter((x) => x !== id) : [...old, id].slice(-FOCUS_LIMIT),
          ),
      }),
      h(
        Btn,
        {
          className: "wide big",
          iconEnd: "arrow",
          disabled: busy,
          onClick: () => app.generate(player, { position, archetype, foot, focus }),
        },
        busy
          ? T("Calculando…", "Calculating…", "Calculando…")
          : T("Gerar build", "Generate build", "Generar build"),
      ),
    );
  }

  function PlayersPage({ app }) {
    const T = useT();
    const { players, selected, busy } = app.state;
    const [pos, setPos] = useState("all");
    const [era, setEra] = useState("all");
    const [limit, setLimit] = useState(PAGE_SIZE);
    const list = useMemo(
      () =>
        searchPlayers(players, app.query).filter(
          (p) =>
            (pos === "all" || group(p) === pos) && (era === "all" || (p.era ?? "atual") === era),
        ),
      [players, app.query, pos, era],
    );
    return h(
      React.Fragment,
      null,
      h(SearchBox, { app, query: app.query, onQuery: app.search }),
      h(
        "div",
        { className: "split" },
        h(
          "div",
          { className: "stack" },
          h(
            Panel,
            null,
            h(Chips, {
              label: T("Posição", "Position", "Posición"),
              options: groupOptions(T),
              value: pos,
              onChange: setPos,
            }),
            h(Chips, {
              label: T("Época", "Era", "Época"),
              options: eraOptions(T),
              value: era,
              onChange: setEra,
            }),
            h(
              "p",
              { className: "count", role: "status" },
              `${list.length} ${T("jogadores", "players", "jugadores")}`,
            ),
            list.length
              ? h(
                  "ul",
                  { className: "players" },
                  list.slice(0, limit).map((p) => h(PlayerCard, { key: p.id, app, player: p })),
                )
              : h(
                  "p",
                  { className: "muted" },
                  T(
                    "Nenhum jogador do app combina com a busca. Veja os resultados da internet abaixo ou limpe os filtros.",
                    "No player in the app matches. See the internet results below or clear the filters.",
                    "Ningún jugador de la app coincide. Mira los resultados de internet abajo o limpia los filtros.",
                  ),
                ),
            list.length > limit &&
              h(
                Btn,
                { kind: "ghost", className: "wide", onClick: () => setLimit(limit + PAGE_SIZE) },
                T("Mostrar mais", "Show more", "Mostrar más"),
              ),
            h(core.OnlineSearch, {
              query: app.query,
              localMatches: list.length,
              onSave: app.state.addPlayer,
              onImported: app.state.setSelected,
              onGoalkeeper: (name) => {
                app.setScratchPreset({ position: "GK", reference: name, nonce: Date.now() });
                app.go("scratch");
              },
            }),
          ),
        ),
        selected && h(BuilderPanel, { key: selected.id, app, player: selected }),
      ),
      selected &&
        h(
          "div",
          { className: "pickbar only-mobile" },
          h("b", null, selected.name),
          h(
            Btn,
            {
              kind: "ghost",
              className: "btn-sm",
              onClick: () => document.getElementById("builder")?.scrollIntoView({ behavior: "smooth" }),
            },
            T("Ajustar", "Adjust", "Ajustar"),
          ),
          h(
            Btn,
            { className: "btn-sm", disabled: busy, onClick: () => app.generate(selected) },
            T("Gerar build", "Generate", "Generar build"),
          ),
        ),
    );
  }

  /* ---------- Ready builds ---------- */

  const topAttributes = (pack, archetype, count) =>
    Object.entries(archetype.affinity ?? {})
      .sort((a, b) => b[1] - a[1])
      .slice(0, count)
      .map(([id]) => pack.attributes.find((a) => a.id === id)?.name ?? id);

  function ReadyPage({ app }) {
    const T = useT();
    const { pack, players, busy } = app.state;
    const [category, setCategory] = useState("all");
    const [id, setId] = useState("");
    const [position, setPosition] = useState("");
    const [era, setEra] = useState("all");
    const known = (a) => a.positions.filter((x) => pack.positions.some((p) => p.id === x));
    const archetypes = pack.archetypes.filter(
      (a) => category === "all" || known(a).some((x) => core.positionGroup(x) === category),
    );
    const chosen = pack.archetypes.find((a) => a.id === id);
    const list = useMemo(
      () =>
        chosen && position
          ? core.pickByEra(
              core.recommend({ archetypeId: chosen.id, position, players, pack, limit: 400 }),
              era,
            )
          : [],
      [chosen, position, players, pack, era],
    );
    const results = useRef(null);
    const choose = (a) => {
      setId(a.id);
      setPosition(
        known(a).find((x) => category === "all" || core.positionGroup(x) === category) ?? "",
      );
      requestAnimationFrame(() =>
        results.current?.scrollIntoView({ block: "start", behavior: "smooth" }),
      );
    };
    return h(
      "div",
      { className: "stack" },
      h(
        Panel,
        {
          title: T("Escolha o arquétipo", "Pick the archetype", "Elige el arquetipo"),
          icon: h(Icon, { name: "star" }),
        },
        h(Chips, {
          label: T("Categoria", "Category", "Categoría"),
          options: groupOptions(T),
          value: category,
          onChange: setCategory,
        }),
        h(
          "ul",
          { className: "archetypes" },
          archetypes.map((a) =>
            h(
              "li",
              { key: a.id },
              h(
                "button",
                {
                  type: "button",
                  className: `archetype tone-${core.positionGroup(a.positions[0])}`,
                  "aria-pressed": a.id === id,
                  onClick: () => choose(a),
                },
                h("b", null, a.namePt || a.name),
                h("small", null, known(a).map((x) => core.positionLabel(x)).join(" / ")),
                h("small", null, topAttributes(pack, a, 3).join(" · ")),
              ),
            ),
          ),
        ),
      ),
      h(
        "div",
        { ref: results, className: "anchor" },
        chosen
          ? h(
              Panel,
              {
                title: T(
                  `Quem inspira: ${chosen.namePt || chosen.name}`,
                  `Who inspires: ${chosen.name}`,
                  `Quién inspira: ${chosen.namePt || chosen.name}`,
                ),
                icon: h(Icon, { name: "user" }),
              },
              h(
                "div",
                { className: "row between" },
                h(Chips, {
                  label: T("Posição", "Position", "Posición"),
                  options: known(chosen).map((x) => [x, core.positionLabel(x)]),
                  value: position,
                  onChange: setPosition,
                }),
                h(LevelSelect, { app, id: "ready-level" }),
              ),
              h(Chips, {
                label: T("Época", "Era", "Época"),
                options: eraOptions(T),
                value: era,
                onChange: setEra,
              }),
              list[0]?.score < 60 &&
                h(
                  "p",
                  { className: "note warn", role: "status" },
                  h(Icon, { name: "info", size: 18 }),
                  T(
                    "Nenhum jogador encaixa bem nesta combinação.",
                    "No player fits this combination well.",
                    "Ningún jugador encaja bien en esta combinación.",
                  ),
                ),
              h(
                "ol",
                { className: "fits" },
                list.map((item) =>
                  h(
                    "li",
                    { key: item.player.id, className: `tone-${group(item.player)}` },
                    h("span", { className: "thumb" }, h(PlayerPhoto, { player: item.player })),
                    h(
                      "span",
                      { className: "fit-text" },
                      h("b", null, item.player.name),
                      h("small", null, item.sharedStrengths.join(" · ")),
                    ),
                    h(
                      "span",
                      { className: "fit-score" },
                      h("b", null, `${item.score.toFixed(0)}%`),
                      h("small", null, T("encaixe", "fit", "encaje")),
                    ),
                    h(
                      Btn,
                      {
                        className: "btn-sm",
                        disabled: busy,
                        "aria-label": T(
                          `Gerar build com ${item.player.name}`,
                          `Generate build with ${item.player.name}`,
                          `Generar build con ${item.player.name}`,
                        ),
                        onClick: () =>
                          app.generate(item.player, { position, archetype: chosen.id }),
                      },
                      T("Gerar", "Build", "Generar"),
                    ),
                  ),
                ),
              ),
              h(
                "p",
                { className: "muted small" },
                T(
                  "O encaixe mistura 60% arquétipo e 40% posição, com base em perfis estimados.",
                  "Fit mixes 60% archetype and 40% position, based on estimated profiles.",
                  "El encaje mezcla 60% arquetipo y 40% posición, según perfiles estimados.",
                ),
              ),
            )
          : h(
              "p",
              { className: "hint" },
              T(
                "Toque num arquétipo para ver os jogadores que combinam com ele.",
                "Tap an archetype to see the players that match it.",
                "Toca un arquetipo para ver los jugadores que combinan con él.",
              ),
            ),
      ),
    );
  }

  /* ---------- Build lists ---------- */

  function BuildCard({ app, build, when, onDelete, onDuplicate, openLabel }) {
    const T = useT();
    const player = { ...build.player, positions: [build.position] };
    return h(
      "article",
      { className: `build tone-${group(player)}` },
      h(
        "div",
        { className: "build-art" },
        h(PlayerPhoto, { player }),
        h(PosTag, { position: build.position }),
      ),
      h(
        "div",
        { className: "build-body" },
        h(
          "h3",
          null,
          build.player.name,
          isCopy(build) && h("span", { className: "tag" }, T("cópia", "copy", "copia")),
          build.tuned && h("span", { className: "tag" }, T("ajustada", "tuned", "ajustada")),
        ),
        h(
          "p",
          null,
          `${buildName(build)} · ${core.positionLabel(build.position)} · ${T("nível", "level", "nivel")} ${build.level}`,
        ),
        h(
          "p",
          { className: "small" },
          `${T("Pontuação", "Score", "Puntuación")} ${scoreOf(build)} · ${build.spent}/${build.budget} ${T("pontos", "points", "puntos")}`,
        ),
        h("p", { className: "small" }, new Date(when ?? build.createdAt).toLocaleString()),
        h(
          "div",
          { className: "row" },
          h(
            Btn,
            { className: "btn-sm", onClick: () => app.state.openSaved(build) },
            openLabel ?? T("Abrir", "Open", "Abrir"),
          ),
          h(
            Btn,
            { kind: "ghost", className: "btn-sm", icon: "scale", onClick: () => app.addToCompare(build) },
            T("Comparar", "Compare", "Comparar"),
          ),
          onDuplicate &&
            h(
              Btn,
              { kind: "ghost", className: "btn-sm", icon: "copy", onClick: onDuplicate },
              T("Duplicar", "Duplicate", "Duplicar"),
            ),
          onDelete &&
            h(
              Btn,
              { kind: "ghost", className: "btn-sm is-danger", icon: "trash", onClick: onDelete },
              T("Excluir", "Delete", "Eliminar"),
            ),
        ),
      ),
      h(FavButton, {
        name: `${build.player.name}, ${buildName(build)}`,
        on: app.isFavBuild(build.id),
        onClick: () => app.toggleFavBuild(build),
      }),
    );
  }
  const StartButtons = ({ app }) => {
    const T = useT();
    return h(
      React.Fragment,
      null,
      h(Btn, { onClick: () => app.go("players") }, T("Escolher jogador", "Pick a player", "Elegir jugador")),
      h(Btn, { kind: "ghost", onClick: () => app.go("scratch") }, T("Criar do zero", "Start from scratch", "Crear desde cero")),
    );
  };

  function SavedPage({ app }) {
    const T = useT();
    const { saved, cloud } = app.state;
    return h(
      "div",
      { className: "stack" },
      cloud.enabled &&
        h(
          "div",
          { className: "hint row between" },
          h(
            "span",
            null,
            cloud.email
              ? (cloud.message ?? T("Sincronizado com sua conta.", "Synced with your account.", "Sincronizado con tu cuenta."))
              : T(
                  "Salvas só neste navegador. Entre na conta para abrir em outro aparelho.",
                  "Saved in this browser only. Sign in to open them on another device.",
                  "Guardadas solo en este navegador. Inicia sesión para abrirlas en otro dispositivo.",
                ),
          ),
          h(
            Btn,
            { kind: "ghost", className: "btn-sm", onClick: () => app.go("settings") },
            cloud.email ? T("Ver conta", "View account", "Ver cuenta") : T("Entrar", "Sign in", "Entrar"),
          ),
        ),
      saved.length
        ? h(
            "div",
            { className: "grid-2" },
            saved.map((b) =>
              h(BuildCard, {
                key: b.id,
                app,
                build: b,
                openLabel: T("Abrir e editar", "Open and edit", "Abrir y editar"),
                onDuplicate: () => app.duplicate(b),
                onDelete: () => app.askDelete(b),
              }),
            ),
          )
        : h(
            Empty,
            {
              icon: "star",
              title: T("Nenhuma build salva ainda", "No saved builds yet", "Aún no hay builds guardadas"),
              text: T(
                "Gere uma build e toque em “Salvar build”. Ela aparece aqui.",
                "Generate a build and tap “Save build”. It shows up here.",
                "Genera una build y toca “Guardar build”. Aparecerá aquí.",
              ),
            },
            h(StartButtons, { app }),
          ),
    );
  }

  function FavoritesPage({ app }) {
    const T = useT();
    const [tab, setTab] = useState(() =>
      !app.favorites.players.length && app.favorites.builds.length ? "builds" : "players",
    );
    const players = app.favorites.players.map((id) => app.state.findPlayer(id)).filter(Boolean);
    const builds = app.favorites.builds;
    const none = tab === "players" ? !players.length : !builds.length;
    return h(
      "div",
      { className: "stack" },
      h(Chips, {
        label: T("Tipo de favorito", "Favorite type", "Tipo de favorito"),
        value: tab,
        onChange: setTab,
        options: [
          ["players", `${T("Jogadores", "Players", "Jugadores")} (${players.length})`],
          ["builds", `Builds (${builds.length})`],
        ],
      }),
      none
        ? h(
            Empty,
            {
              icon: "heart",
              title: T("Nada favoritado aqui", "No favorites here", "Sin favoritos aquí"),
              text: T(
                "Toque no coração de um jogador ou de uma build para guardar aqui.",
                "Tap the heart on a player or a build to keep it here.",
                "Toca el corazón de un jugador o de una build para guardarlo aquí.",
              ),
            },
            h(StartButtons, { app }),
          )
        : h(
            "div",
            { className: "grid-2" },
            tab === "players"
              ? players.map((p) => h(PlayerBuildCard, { key: p.id, app, player: p }))
              : builds.map((b) => h(BuildCard, { key: b.id, app, build: b })),
          ),
    );
  }

  function HistoryPage({ app }) {
    const T = useT();
    if (!app.history.length)
      return h(
        Empty,
        {
          icon: "clock",
          title: T("Seu histórico está vazio", "Your history is empty", "Tu historial está vacío"),
          text: T(
            `As últimas ${HISTORY_LIMIT} builds geradas ou abertas ficam guardadas aqui, mesmo sem salvar.`,
            `The last ${HISTORY_LIMIT} builds you generate or open stay here, even unsaved.`,
            `Las últimas ${HISTORY_LIMIT} builds generadas o abiertas quedan aquí, incluso sin guardar.`,
          ),
        },
        h(StartButtons, { app }),
      );
    return h(
      "div",
      { className: "stack" },
      h(
        "div",
        { className: "row end" },
        h(
          Btn,
          { kind: "ghost", className: "btn-sm", icon: "trash", onClick: app.askClearHistory },
          T("Limpar histórico", "Clear history", "Borrar historial"),
        ),
      ),
      h(
        "div",
        { className: "grid-2" },
        app.history.map((e) =>
          h(BuildCard, { key: e.build.id, app, build: e.build, when: e.at }),
        ),
      ),
    );
  }

  /* ---------- Compare ---------- */

  function CompareRadar({ pack, a, b }) {
    const rows = pack.categories
      .map((c) => {
        const mean = (x) => {
          const list = x.attributes.filter((v) => v.category === c.id);
          return list.length ? list.reduce((s, v) => s + v.final, 0) / list.length : 0;
        };
        return { name: c.name, a: mean(a), b: mean(b) };
      })
      .filter((r) => r.a || r.b);
    if (rows.length < 3) return null;
    const at = (i, r) => {
      const angle = (Math.PI * 2 * i) / rows.length - Math.PI / 2;
      return [150 + Math.cos(angle) * r, 120 + Math.sin(angle) * r];
    };
    const shape = (r) => rows.map((x, i) => at(i, r(x)).map((v) => v.toFixed(1)).join(",")).join(" ");
    return h(
      "svg",
      {
        viewBox: "0 0 300 240",
        className: "radar",
        role: "img",
        "aria-label": rows
          .map((r) => `${r.name}: A ${Math.round(r.a)}, B ${Math.round(r.b)}`)
          .join("; "),
      },
      [0.25, 0.5, 0.75, 1].map((k) =>
        h("polygon", { key: k, className: "grid", points: shape(() => 88 * k) }),
      ),
      h("polygon", { className: "area-a", points: shape((x) => (88 * x.a) / 99) }),
      h("polygon", { className: "area-b", points: shape((x) => (88 * x.b) / 99) }),
      rows.map((r, i) => {
        const [x, y] = at(i, 106);
        return h(
          "text",
          { key: r.name, x, y, textAnchor: "middle", dominantBaseline: "middle" },
          r.name,
        );
      }),
    );
  }

  function ComparePage({ app }) {
    const T = useT();
    const { pack } = app.state;
    const [onlyDiff, setOnlyDiff] = useState(false);
    const pool = uniqueById([
      ...app.history.map((e) => e.build),
      ...app.favorites.builds,
      ...app.state.saved,
    ]);
    if (pool.length < 2)
      return h(
        Empty,
        {
          icon: "scale",
          title: T("Você precisa de duas builds", "You need two builds", "Necesitas dos builds"),
          text: T(
            "Gere pelo menos duas builds. Elas entram no histórico e ficam disponíveis para comparar.",
            "Generate at least two builds. They go to your history and become available here.",
            "Genera al menos dos builds. Entran en el historial y quedan disponibles para comparar.",
          ),
        },
        h(StartButtons, { app }),
      );
    const find = (id) => pool.find((b) => b.id === id);
    const a = find(app.compare[0]) ?? pool.find((b) => b.id !== app.compare[1]);
    const b = find(app.compare[1]) ?? pool.find((x) => x.id !== a.id);
    const picker = (slot, value) =>
      h(
        "label",
        { className: `field slot-${slot}` },
        `Build ${slot === 0 ? "A" : "B"}`,
        h(
          "select",
          {
            value: value.id,
            onChange: (e) =>
              app.setCompare(slot === 0 ? [e.target.value, b.id] : [a.id, e.target.value]),
          },
          pool.map((x) =>
            h(
              "option",
              { key: x.id, value: x.id },
              `${x.player.name} · ${buildName(x)} · ${core.positionLabel(x.position)} · ${T("nv.", "lv.", "nv.")} ${x.level}${isCopy(x) ? ` (${T("cópia", "copy", "copia")})` : ""}`,
            ),
          ),
        ),
      );
    const facts = [
      [T("Arquétipo", "Archetype", "Arquetipo"), buildName],
      [T("Posição", "Position", "Posición"), (x) => core.positionLabel(x.position)],
      [T("Nível", "Level", "Nivel"), (x) => x.level],
      [T("Pontuação", "Score", "Puntuación"), scoreOf],
      [T("Pontos usados", "Points used", "Puntos usados"), (x) => `${x.spent}/${x.budget}`],
      [T("Pé", "Foot", "Pie"), (x) => (x.foot ? footName(T, x.foot.dominant) : "—")],
      [
        T("Altura e peso", "Height and weight", "Altura y peso"),
        (x) => (x.physical ? `${x.physical.heightCm} cm, ${x.physical.weightKg} kg` : "—"),
      ],
    ];
    const value = (x, id) => {
      const attr = x.attributes.find((v) => v.id === id);
      return attr && !attr.locked ? attr.final : null;
    };
    const categories = pack.categories
      .map((c) => ({
        name: c.name,
        rows: pack.attributes
          .filter((x) => x.category === c.id)
          .map((x) => ({ id: x.id, name: x.name, a: value(a, x.id), b: value(b, x.id) }))
          .filter((r) => (r.a !== null || r.b !== null) && (!onlyDiff || r.a !== r.b)),
      }))
      .filter((c) => c.rows.length);
    const names = (x) => x.playstyles.map((p) => p.namePt ?? p.name);
    const shared = names(a).filter((n) => names(b).includes(n));
    const tags = (list) =>
      list.length
        ? h("ul", { className: "stats" }, list.map((n) => h("li", { key: n }, n)))
        : h("p", { className: "muted small" }, T("Nenhum", "None", "Ninguno"));
    return h(
      "div",
      { className: "stack" },
      h(
        Panel,
        { className: "versus" },
        picker(0, a),
        h(
          "button",
          {
            type: "button",
            className: "round swap",
            "aria-label": T("Inverter builds", "Swap builds", "Invertir builds"),
            onClick: () => app.setCompare([b.id, a.id]),
          },
          h(Icon, { name: "swap" }),
        ),
        picker(1, b),
      ),
      h(
        "div",
        { className: "grid-2" },
        h(
          Panel,
          { title: T("Resumo", "Summary", "Resumen"), icon: h(Icon, { name: "chart" }) },
          h(
            "table",
            { className: "vs-table" },
            h(
              "thead",
              null,
              h(
                "tr",
                null,
                h("th", { scope: "col" }, h("span", { className: "sr-only" }, T("Item", "Item", "Elemento"))),
                h("th", { scope: "col", className: "col-a" }, `A · ${a.player.name}`),
                h("th", { scope: "col", className: "col-b" }, `B · ${b.player.name}`),
              ),
            ),
            h(
              "tbody",
              null,
              facts.map(([label, get]) =>
                h(
                  "tr",
                  { key: label, className: get(a) === get(b) ? "" : "diff" },
                  h("th", { scope: "row" }, label),
                  h("td", null, get(a)),
                  h("td", null, get(b)),
                ),
              ),
            ),
          ),
        ),
        h(
          Panel,
          { title: T("Perfil por área", "Profile by area", "Perfil por área"), icon: h(Icon, { name: "star" }) },
          h(CompareRadar, { pack, a, b }),
          h(
            "p",
            { className: "legend" },
            h("span", { className: "key-a" }, `A · ${a.player.name}`),
            h("span", { className: "key-b" }, `B · ${b.player.name}`),
          ),
        ),
      ),
      h(
        Panel,
        {
          title: T("Atributos", "Attributes", "Atributos"),
          icon: h(Icon, { name: "chart" }),
          action: h(
            "label",
            { className: "check" },
            h("input", {
              type: "checkbox",
              checked: onlyDiff,
              onChange: (e) => setOnlyDiff(e.target.checked),
            }),
            T("Só diferenças", "Differences only", "Solo diferencias"),
          ),
        },
        categories.length
          ? h(
              "div",
              { className: "vs-cols" },
              categories.map((c) =>
                h(
                  "div",
                  { key: c.name, className: "vs-cat" },
                  h("h3", null, c.name),
                  c.rows.map((r) => {
                    const d = (r.a ?? 0) - (r.b ?? 0);
                    return h(
                      "div",
                      { key: r.id, className: "vs-row" },
                      h("span", { className: "vs-name" }, r.name),
                      h("b", { className: d > 0 ? "win-a" : "" }, r.a ?? "—"),
                      h(
                        "span",
                        { className: "vs-bars", "aria-hidden": true },
                        h("i", { className: "bar-a", style: { "--v": `${r.a ?? 0}%` } }),
                        h("i", { className: "bar-b", style: { "--v": `${r.b ?? 0}%` } }),
                      ),
                      h("b", { className: d < 0 ? "win-b" : "" }, r.b ?? "—"),
                      h(
                        "small",
                        null,
                        r.a === null || r.b === null || d === 0
                          ? "="
                          : `${d > 0 ? "A" : "B"} +${Math.abs(d)}`,
                      ),
                    );
                  }),
                ),
              ),
            )
          : h(
              "p",
              { className: "muted" },
              T("Os atributos são iguais.", "The attributes are the same.", "Los atributos son iguales."),
            ),
      ),
      h(
        Panel,
        { title: T("Estilos de jogo", "PlayStyles", "Estilos de juego"), icon: h(Icon, { name: "star" }) },
        h(
          "div",
          { className: "style-cols" },
          h("div", null, h("h3", null, T("Nas duas", "In both", "En ambas")), tags(shared)),
          h("div", null, h("h3", null, T("Só na A", "Only in A", "Solo en A")), tags(names(a).filter((n) => !shared.includes(n)))),
          h("div", null, h("h3", null, T("Só na B", "Only in B", "Solo en B")), tags(names(b).filter((n) => !shared.includes(n)))),
        ),
      ),
    );
  }

  /* ---------- Your Pro ---------- */

  function ProPage({ app }) {
    const T = useT();
    const { pack } = app.state;
    const [id, setId] = useState(pack.archetypes[0]?.id ?? "");
    const slots = core.playstyleSlots(app.level);
    const index = pack.levels.findIndex((l) => l.level === app.level);
    const next = pack.levels[index + 1];
    const top = Math.max(...pack.levels.map((l) => l.budget));
    const archetype = pack.archetypes.find((a) => a.id === id) ?? pack.archetypes[0];
    const rules = archetype?.attributeRules ?? {};
    return h(
      "div",
      { className: "stack" },
      h(
        "div",
        { className: "grid-2" },
        h(
          Panel,
          { title: T("Nível e pontos", "Level and points", "Nivel y puntos"), icon: h(Crown, { size: 24 }) },
          h(
            "div",
            { className: "pro-tiles" },
            h("div", { className: "pro-tile" }, h(LevelSelect, { app })),
            h(
              "div",
              { className: "pro-tile" },
              h("span", { className: "field" }, T("Pontos Disponíveis", "Available Points", "Puntos Disponibles")),
              h("strong", null, app.points),
            ),
          ),
          h("input", {
            type: "range",
            min: 0,
            max: pack.levels.length - 1,
            value: index,
            "aria-label": T("Nível do Pro", "Pro level", "Nivel del Pro"),
            "aria-valuetext": `${T("Nível", "Level", "Nivel")} ${app.level}`,
            onChange: (e) => app.state.setLevel(pack.levels[Number(e.target.value)].level),
          }),
          h(
            "p",
            { className: "muted" },
            next
              ? T(
                  `Próximo nível (${next.level}): +${next.budget - pack.levels[index].budget} pontos.`,
                  `Next level (${next.level}): +${next.budget - pack.levels[index].budget} points.`,
                  `Próximo nivel (${next.level}): +${next.budget - pack.levels[index].budget} puntos.`,
                )
              : T("Você está no nível máximo.", "You are at the max level.", "Estás en el nivel máximo."),
          ),
          h(RulesNote),
        ),
        h(
          Panel,
          { title: T("Progressão", "Progression", "Progresión"), icon: h(Icon, { name: "chart" }) },
          h(
            "div",
            {
              className: "levels",
              role: "img",
              "aria-label": T(
                `Pontos por nível, do ${pack.levels[0].level} ao ${app.maxLevel}. Máximo ${top}.`,
                `Points per level, ${pack.levels[0].level} to ${app.maxLevel}. Max ${top}.`,
                `Puntos por nivel, del ${pack.levels[0].level} al ${app.maxLevel}. Máximo ${top}.`,
              ),
            },
            pack.levels.map((l) =>
              h("i", {
                key: l.level,
                className: l.level === app.level ? "now" : l.level < app.level ? "done" : "",
                style: { "--v": `${(l.budget / top) * 100}%` },
                title: `${l.level}: ${l.budget}`,
              }),
            ),
          ),
          h(
            "dl",
            { className: "facts" },
            h(
              Fact,
              { label: T("Espaços de estilo", "PlayStyle slots", "Espacios de estilo") },
              `${slots.open}/${slots.total}`,
            ),
            h(
              Fact,
              { label: T("Próximos espaços", "Next slots", "Próximos espacios") },
              slots.lockedUntil.length
                ? slots.lockedUntil.map((l) => `${T("nv.", "lv.", "nv.")} ${l}`).join(", ")
                : T("Todos abertos", "All open", "Todos abiertos"),
            ),
          ),
        ),
      ),
      h(
        Panel,
        {
          title: T("Regras dos atributos", "Attribute rules", "Reglas de atributos"),
          icon: h(Icon, { name: "info" }),
        },
        h(
          "label",
          { className: "field" },
          T("Arquétipo", "Archetype", "Arquetipo"),
          h(
            "select",
            { value: archetype?.id, onChange: (e) => setId(e.target.value) },
            pack.archetypes.map((a) =>
              h("option", { key: a.id, value: a.id }, core.archetypeLabel(a.name, a.namePt)),
            ),
          ),
        ),
        h(
          "p",
          { className: "muted small" },
          T(
            "Valor inicial e teto de cada atributo neste arquétipo.",
            "Starting value and cap of each attribute in this archetype.",
            "Valor inicial y tope de cada atributo en este arquetipo.",
          ),
        ),
        h(
          "div",
          { className: "vs-cols" },
          pack.categories.map((c) => {
            const rows = pack.attributes.filter((x) => x.category === c.id && rules[x.id]);
            return (
              rows.length > 0 &&
              h(
                "div",
                { key: c.id, className: "vs-cat" },
                h("h3", null, c.name),
                rows.map((x) =>
                  h(
                    "div",
                    { key: x.id, className: "rule-row" },
                    h("span", null, x.name),
                    h(
                      "span",
                      { className: "range", "aria-hidden": true },
                      h("i", {
                        style: { "--from": `${rules[x.id].start}%`, "--to": `${rules[x.id].cap}%` },
                      }),
                    ),
                    h("b", null, `${rules[x.id].start} a ${rules[x.id].cap}`),
                  ),
                ),
              )
            );
          }),
        ),
      ),
    );
  }

  /* ---------- Settings ---------- */

  function useInstallPrompt() {
    const [event, setEvent] = useState(installEvent);
    useEffect(() => {
      const sync = () => setEvent(installEvent);
      addEventListener("fc27:install", sync);
      return () => removeEventListener("fc27:install", sync);
    }, []);
    return event;
  }
  let installEvent = null;
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    installEvent = e;
    dispatchEvent(new Event("fc27:install"));
  });
  addEventListener("appinstalled", () => {
    installEvent = null;
    dispatchEvent(new Event("fc27:install"));
  });

  function PhotoCredits() {
    const T = useT();
    return h(
      Panel,
      { title: T("Créditos das fotos", "Photo credits", "Créditos de las fotos"), icon: h(Icon, { name: "camera" }) },
      h(
        "details",
        { className: "credits" },
        h("summary", null, T("Ver autores e licenças", "See authors and licenses", "Ver autores y licencias")),
        h(
          "p",
          { className: "muted small" },
          T(
            "Fotos do Wikimedia Commons, recortadas e redimensionadas, sob a mesma licença do original. Os jogadores retratados não patrocinam nem endossam este app.",
            "Photos from Wikimedia Commons, cropped and resized, under the same license as the original. The players shown do not sponsor or endorse this app.",
            "Fotos de Wikimedia Commons, recortadas y redimensionadas, con la misma licencia del original. Los jugadores retratados no patrocinan ni respaldan esta app.",
          ),
        ),
        h(
          "ul",
          null,
          [...Object.values(PLAYER_PHOTOS), STADIUM_PHOTO].map((x) =>
            h(
              "li",
              { key: x.source },
              h("a", { href: x.source, target: "_blank", rel: "noreferrer" }, x.name),
              h("span", null, x.author),
              x.licenseUrl
                ? h("a", { href: x.licenseUrl, target: "_blank", rel: "noreferrer" }, x.license)
                : h("span", null, x.license),
            ),
          ),
        ),
      ),
    );
  }
  function SettingsPage({ app }) {
    const T = useT();
    const { lang, setLang } = core.useI18n();
    const { pack, cloud } = app.state;
    const install = useInstallPrompt();
    const links = [
      ["favorites", "heart", T("Favoritos", "Favorites", "Favoritos")],
      ["team", "team", T("Montar o time inteiro", "Build the whole team", "Armar el equipo completo")],
      ["pro", "chart", T("Seu Pro: nível e regras", "Your Pro: level and rules", "Tu Pro: nivel y reglas")],
      ...(app.isAdmin
        ? [["data", "gear", T("Dados e base de regras", "Data and rule set", "Datos y base de reglas")]]
        : []),
    ];
    return h(
      "div",
      { className: "grid-2 top" },
      h(
        "div",
        { className: "stack" },
        h(core.AccountCard, { cloud }),
        h(
          Panel,
          { title: T("Idioma", "Language", "Idioma"), icon: h(Icon, { name: "gear" }) },
          h(Chips, {
            label: T("Idioma", "Language", "Idioma"),
            options: core.languages.map((l) => [l.id, l.label]),
            value: lang,
            onChange: setLang,
          }),
        ),
        h(
          Panel,
          { title: T("Atalhos", "Shortcuts", "Atajos"), icon: h(Icon, { name: "star" }) },
          h(
            "ul",
            { className: "links" },
            links.map(([id, icon, label]) =>
              h(
                "li",
                { key: id },
                h(
                  "button",
                  { type: "button", onClick: () => app.go(id) },
                  h(Icon, { name: icon }),
                  h("span", null, label),
                  h(Icon, { name: "arrow", size: 18 }),
                ),
              ),
            ),
          ),
        ),
      ),
      h(
        "div",
        { className: "stack" },
        h(core.BackupCard, { onExport: app.exportData, onImportData: app.importData }),
        install &&
          h(
            Panel,
            { title: T("Instalar no aparelho", "Install on this device", "Instalar en el dispositivo"), icon: h(Icon, { name: "home" }) },
            h(
              "p",
              { className: "muted" },
              T(
                "Abra o app direto da tela inicial, em tela cheia.",
                "Open the app from your home screen, full screen.",
                "Abre la app desde la pantalla de inicio, a pantalla completa.",
              ),
            ),
            h(Btn, { onClick: () => install.prompt() }, T("Instalar app", "Install app", "Instalar app")),
          ),
        h(
          Panel,
          { title: T("Base de regras", "Rule set", "Base de reglas"), icon: h(Icon, { name: "info" }) },
          h(
            "dl",
            { className: "facts" },
            h(Fact, { label: T("Nome", "Name", "Nombre") }, pack.name),
            h(Fact, { label: T("Versão", "Version", "Versión") }, pack.version),
            h(
              Fact,
              { label: T("Situação", "Status", "Estado") },
              pack.provenance.status === "official"
                ? T("Oficial", "Official", "Oficial")
                : T("Não oficial", "Unofficial", "No oficial"),
            ),
          ),
          h(RulesNote),
        ),
        h(PhotoCredits),
      ),
    );
  }

  /* ---------- Result ---------- */

  function ResultPage({ app }) {
    const T = useT();
    const s = app.state;
    const b = s.build;
    if (!b)
      return h(
        Empty,
        {
          icon: "star",
          title: T("Nenhuma build gerada ainda", "No build yet", "Aún no hay build"),
          text: T(
            "Escolha um jogador ou comece do zero para ver o resultado aqui.",
            "Pick a player or start from scratch to see the result here.",
            "Elige un jugador o empieza desde cero para ver el resultado aquí.",
          ),
        },
        h(StartButtons, { app }),
      );
    return h(
      React.Fragment,
      null,
      h(
        "div",
        { className: "panel actions" },
        h(
          "div",
          { className: "score" },
          h("strong", null, scoreOf(b)),
          h("small", null, T("pontuação", "score", "puntuación")),
        ),
        h(
          Btn,
          { icon: s.isSaved ? "check" : "star", disabled: s.isSaved, onClick: () => app.save(b) },
          s.isSaved ? T("Salva", "Saved", "Guardada") : T("Salvar build", "Save build", "Guardar build"),
        ),
        h(
          Btn,
          {
            kind: "ghost",
            icon: "heart",
            "aria-pressed": app.isFavBuild(b.id),
            onClick: () => app.toggleFavBuild(b),
          },
          app.isFavBuild(b.id)
            ? T("Favorita", "Favorite", "Favorita")
            : T("Favoritar", "Favorite", "Favorito"),
        ),
        h(
          Btn,
          { kind: "ghost", icon: "scale", onClick: () => app.addToCompare(b) },
          T("Comparar", "Compare", "Comparar"),
        ),
      ),
      h(
        "div",
        { className: "result" },
        h(core.ResultScreen, {
          playerSource: s.findPlayer(b.player.id) ?? undefined,
          build: b,
          pack: s.pack,
          isSaved: s.isSaved,
          canRegenerate: s.canRegenerate,
          busy: s.busy,
          onSave: () => app.save(b),
          onPosition: s.changePosition,
          onHome: () => app.go("home"),
          onArchetype: s.changeArchetype,
          onLevel: s.changeLevel,
          onTune: s.tune,
          onResetTune: s.resetTune,
          tuneNote: s.tuneNote,
        }),
      ),
    );
  }

  /* ---------- App ---------- */

  function pageHeader(T, app) {
    const b = app.state.build;
    return {
      players: [
        T("Por Jogador", "By Player", "Por Jugador"),
        T("Escolha a referência e ajuste como quer jogar.", "Pick a reference and set how you want to play.", "Elige la referencia y ajusta cómo quieres jugar."),
      ],
      ready: [
        T("Build Pronta", "Ready Build", "Build Lista"),
        T("Comece pelo arquétipo e veja quem combina com ele.", "Start from the archetype and see who matches.", "Empieza por el arquetipo y mira quién combina."),
      ],
      scratch: [
        T("Do Zero", "From Scratch", "Desde Cero"),
        T("Defina posição, prioridades e corpo. O app distribui os pontos.", "Set position, priorities and body. The app spends the points.", "Define posición, prioridades y cuerpo. La app reparte los puntos."),
      ],
      result: b
        ? [b.player.name, `${buildName(b)} · ${core.positionLabel(b.position)} · ${T("nível", "level", "nivel")} ${b.level}`]
        : ["Build", ""],
      saved: [
        T("Meus Builds", "My Builds", "Mis Builds"),
        T("Abra, edite, duplique ou compare o que você salvou.", "Open, edit, duplicate or compare what you saved.", "Abre, edita, duplica o compara lo que guardaste."),
      ],
      favorites: [
        T("Favoritos", "Favorites", "Favoritos"),
        T("Jogadores e builds que você marcou.", "Players and builds you marked.", "Jugadores y builds que marcaste."),
      ],
      compare: [
        T("Comparar", "Compare", "Comparar"),
        T("Duas builds lado a lado, ponto por ponto.", "Two builds side by side, point by point.", "Dos builds lado a lado, punto por punto."),
      ],
      history: [
        T("Histórico", "History", "Historial"),
        T("As últimas builds que você gerou ou abriu.", "The latest builds you generated or opened.", "Las últimas builds que generaste o abriste."),
      ],
      pro: [
        T("Seu Pro", "Your Pro", "Tu Pro"),
        T("Nível, pontos e limites de cada arquétipo.", "Level, points and limits of each archetype.", "Nivel, puntos y límites de cada arquetipo."),
      ],
      team: [
        T("Time", "Team", "Equipo"),
        T("Um arquétipo e uma inspiração para cada vaga.", "An archetype and an inspiration for each slot.", "Un arquetipo y una inspiración para cada puesto."),
      ],
      settings: [
        T("Configurações", "Settings", "Ajustes"),
        T("Conta, idioma e cópia de segurança.", "Account, language and backup.", "Cuenta, idioma y copia de seguridad."),
      ],
      data: [T("Dados", "Data", "Datos"), T("Base de regras e jogadores.", "Rule set and players.", "Base de reglas y jugadores.")],
    }[app.page];
  }

  return function App() {
    const T = useT();
    const state = core.useAppState();
    const isAdmin = core.useIsAdmin();
    const [favorites, setFavorites] = useStored(KEYS.favorites, cleanFavorites);
    const [history, setHistory] = useStored(KEYS.history, cleanHistory);
    const [compare, setCompare] = useState([null, null]);
    const [query, search] = useState("");
    const [homeQuery, setHomeQuery] = useState("");
    const [scratchPreset, setScratchPreset] = useState(null);
    const [toast, setToast] = useState(null);
    const [ask, setAsk] = useState(null);
    const page = state.page === "data" && !isAdmin ? "settings" : state.page;
    const go = state.setPage;

    useRouting(page, go, (first) => {
      if (first === "result" && history[0]) state.openSaved(history[0].build);
      else go(first);
    });
    useEffect(() => {
      if (!toast) return;
      const timer = setTimeout(() => setToast(null), 3500);
      return () => clearTimeout(timer);
    }, [toast]);
    useEffect(() => {
      if (!state.selected && state.players[0]) state.setSelected(state.players[0]);
    }, []);

    // Keep what is needed to reopen the build later; the engine debug table is not.
    const slim = ({ debugTable, ...build }) => ({
      ...build,
      playerSnapshot: build.playerSnapshot ?? state.findPlayer(build.player.id) ?? undefined,
    });
    useEffect(() => {
      const build = state.build;
      if (!build) return;
      setHistory((old) =>
        [
          { at: new Date().toISOString(), build: slim(build) },
          ...old.filter((e) => e.build.id !== build.id),
        ].slice(0, HISTORY_LIMIT),
      );
      // A favorite shows the build as it is now, not as it was when marked.
      if (favorites.builds.some((b) => b.id === build.id))
        setFavorites((old) => ({
          ...old,
          builds: old.builds.map((b) => (b.id === build.id ? slim(build) : b)),
        }));
    }, [state.build]);

    const isFavPlayer = (id) => favorites.players.includes(id);
    const isFavBuild = (id) => favorites.builds.some((b) => b.id === id);
    const favToast = (removed) =>
      setToast(
        removed
          ? T("Removido dos favoritos.", "Removed from favorites.", "Quitado de favoritos.")
          : T("Adicionado aos favoritos.", "Added to favorites.", "Añadido a favoritos."),
      );

    const app = {
      state,
      page,
      go,
      isAdmin,
      level: state.level,
      maxLevel: Math.max(...state.pack.levels.map((l) => l.level)),
      points:
        state.pack.levels.find((l) => l.level === state.level)?.budget.toLocaleString("pt-BR") ?? "—",
      query,
      search,
      setScratchPreset,
      favorites,
      history,
      compare,
      setCompare,
      isFavPlayer,
      isFavBuild,
      toggleFavPlayer: (p) => {
        const had = isFavPlayer(p.id);
        setFavorites((old) => ({
          ...old,
          players: had ? old.players.filter((id) => id !== p.id) : [p.id, ...old.players],
        }));
        favToast(had);
      },
      toggleFavBuild: (b) => {
        const had = isFavBuild(b.id);
        setFavorites((old) => ({
          ...old,
          builds: had ? old.builds.filter((x) => x.id !== b.id) : [slim(b), ...old.builds],
        }));
        favToast(had);
      },
      generate: (player, { position, archetype, foot, focus } = {}) => {
        // Another foot makes another base: its own id keeps it through later edits.
        const base =
          foot && foot !== player.preferredFoot
            ? { ...player, id: `${player.id}~${foot}`, preferredFoot: foot }
            : player;
        state.setSelected(player);
        state.pickBuild(base, archetype || undefined, position || undefined, focus);
      },
      save: (b) => {
        state.save(b);
        setToast(T("Build salva em Meus Builds.", "Build saved to My Builds.", "Build guardada en Mis Builds."));
      },
      duplicate: (b) => {
        state.save({
          ...b,
          id: `${b.id.split("-copy-")[0]}-copy-${Date.now().toString(36)}`,
          createdAt: new Date().toISOString(),
        });
        setToast(T("Build duplicada.", "Build duplicated.", "Build duplicada."));
      },
      askDelete: (b) =>
        setAsk({
          title: T("Excluir esta build?", "Delete this build?", "¿Eliminar esta build?"),
          text: T(
            `${b.player.name}, ${buildName(b)}. Ela sai de Meus Builds${state.cloud.email ? " e da sua conta" : ""}.`,
            `${b.player.name}, ${buildName(b)}. It leaves My Builds${state.cloud.email ? " and your account" : ""}.`,
            `${b.player.name}, ${buildName(b)}. Sale de Mis Builds${state.cloud.email ? " y de tu cuenta" : ""}.`,
          ),
          ok: T("Excluir", "Delete", "Eliminar"),
          run: () => {
            state.deleteSaved(b.id);
            setToast(T("Build excluída.", "Build deleted.", "Build eliminada."));
          },
        }),
      askClearHistory: () =>
        setAsk({
          title: T("Limpar o histórico?", "Clear the history?", "¿Borrar el historial?"),
          text: T(
            "As builds salvas e favoritas continuam guardadas.",
            "Saved and favorite builds are kept.",
            "Las builds guardadas y favoritas se conservan.",
          ),
          ok: T("Limpar", "Clear", "Borrar"),
          run: () => setHistory(() => []),
        }),
      addToCompare: (b) => {
        const [first, second] = compare;
        if (!first || first === b.id) {
          setCompare([b.id, second]);
          setToast(
            T("Build A escolhida. Agora escolha a B.", "Build A picked. Now pick B.", "Build A elegida. Ahora elige la B."),
          );
          if (!second) return;
        } else setCompare([first, b.id]);
        go("compare");
      },
      exportData: () =>
        JSON.stringify({ ...JSON.parse(state.exportData()), favorites, history }, null, 2),
      importData: (text) => {
        const report = state.importData(text);
        try {
          const file = JSON.parse(text);
          if (file.app === "fc27-build-ai") {
            const fav = cleanFavorites(file.favorites);
            setFavorites((old) => ({
              players: [...new Set([...old.players, ...fav.players])],
              builds: uniqueById([...fav.builds, ...old.builds]),
            }));
            setHistory((old) =>
              [
                ...new Map(
                  [...cleanHistory(file.history), ...old].map((e) => [e.build.id, e]),
                ).values(),
              ]
                .sort((a, b) => b.at.localeCompare(a.at))
                .slice(0, HISTORY_LIMIT),
            );
          }
        } catch {
          // state.importData already reported the invalid file.
        }
        return report;
      },
    };

    const header = pageHeader(T, app);
    const screens = {
      home: () => h(HomePage, { app }),
      players: () => h(PlayersPage, { app }),
      ready: () => h(ReadyPage, { app }),
      scratch: () =>
        h(
          "div",
          { className: "split" },
          h(core.ScratchForm, {
            pack: state.pack,
            busy: state.busy,
            onBuild: state.scratch,
            preset: scratchPreset,
          }),
          h(ProCard, { app }),
        ),
      result: () => h(ResultPage, { app }),
      saved: () => h(SavedPage, { app }),
      favorites: () => h(FavoritesPage, { app }),
      compare: () => h(ComparePage, { app }),
      history: () => h(HistoryPage, { app }),
      pro: () => h(ProPage, { app }),
      team: () =>
        h(core.TeamScreen, {
          players: state.players,
          pack: state.pack,
          level: state.level,
          busy: state.busy,
          onLevel: state.setLevel,
          onBuild: (player, archetype, position) => app.generate(player, { archetype, position }),
        }),
      settings: () => h(SettingsPage, { app }),
      data: () =>
        h(core.DataScreen, {
          pack: state.pack,
          isSample: state.isSample,
          isDefault: state.isDefault,
          customPlayers: state.customPlayers,
          players: state.players,
          onExport: app.exportData,
          onImportData: app.importData,
          onImportPack: state.importPack,
          onResetPack: state.resetPack,
          onAddPlayer: state.addPlayer,
          onRemovePlayer: state.removePlayer,
        }),
    };

    return h(
      "div",
      { className: "app" },
      h(Sidebar, { app }),
      h(
        "div",
        { className: "shell" },
        h(
          "header",
          { className: page === "home" ? "hero hero-home" : "hero" },
          h(TopBar, { app }),
          page === "home"
            ? h(HomeHero, { app, query: homeQuery, setQuery: setHomeQuery })
            : h(PageHero, { title: header[0], text: header[1] }),
        ),
        h(
          "main",
          { key: page, className: `page page-${page}`, "aria-busy": state.busy },
          state.error &&
            h(core.ErrorBox, {
              title: T(
                "Não foi possível gerar a build.",
                "Could not generate the build.",
                "No se pudo generar la build.",
              ),
              messages: state.error,
            }),
          screens[page](),
        ),
      ),
      h(BottomNav, { app }),
      state.busy &&
        h(
          "div",
          { className: "loading", role: "status" },
          h(
            "div",
            { className: "panel" },
            h("b", null, T("Calculando a melhor build…", "Calculating the best build…", "Calculando la mejor build…")),
            h("span", { className: "skeleton", style: { width: "70%" } }),
            h("span", { className: "skeleton" }),
            h("span", { className: "skeleton", style: { width: "85%" } }),
          ),
        ),
      h(
        "div",
        { className: "toasts", role: "status", "aria-live": "polite" },
        toast && h("p", { key: toast }, h(Icon, { name: "check", size: 18 }), toast),
      ),
      h(ConfirmDialog, { ask, onClose: () => setAsk(null) }),
    );
  };
}
