import { Topics } from "./Topics";
import { Lab } from "./lab";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  AudioLines,
  ArrowRight,
  ArrowUpRight,
  Play,
  FileText,
  ChartNoAxesCombined,
  MessagesSquare,
  LayoutDashboard,
  History,
  LogOut,
  Sun,
  Moon,
  Plus,
  Sparkles,
  Check,
  Mic,
  Clock3,
  ChevronRight,
  Target,
  BrainCircuit,
  Compass,
} from "lucide-react";
import "@fontsource-variable/manrope";
import "./style.css";
import { connectGuest, closeGuest, api, average, dims, label, metrics, Home, Session } from "./api";
import { Profile, Setup, Studio } from "./practice";

export function Logo() {
  return (
    <Link className="logo" to="/">
      <i>
        <AudioLines />
      </i>
      Interview<span>IQ</span>
    </Link>
  );
}
import { Wave, ErrorLine } from "./widgets";
function Preview() {
  const [open, set] = useState(false);
  return (
    <div className="preview">
      <div className="between">
        <span className="tag">
          <span className="dot" /> Practice preview
        </span>
        <small>01 / 03</small>
      </div>
      <Wave />
      <p className="eyebrow">Behavioral · Collaboration</p>
      <h3>
        Tell me about a time you turned a disagreement into a better decision.
      </h3>
      <button className="hint" onClick={() => set(!open)}>
        <Sparkles size={17} /> {open ? "Hide" : "Show"} coaching tip{" "}
        <ChevronRight size={16} />
      </button>
      {open && (
        <p>
          Explain what each person wanted, how you compared the options and what
          changed after your decision.
        </p>
      )}
    </div>
  );
}
function Landing() {
  return (
    <div className="landing">
      <header className="between wrap">
        <Logo />
        <a href="#how" className="hide">
          How it works
        </a>
        <div className="row">
          <Link to="/login">Sign in</Link>
          <Link className="btn compact" to="/register">
            Get started <ArrowUpRight />
          </Link>
        </div>
      </header>
      <main className="wrap hero">
        <div>
          <span className="pill">
            <Sparkles size={15} /> AI interview practice
          </span>
          <h1>
            Find your words.
            <br />
            <em>Own the room.</em>
          </h1>
          <p>
            Turn your resume into a personal mock interview. Practise at your
            pace and see exactly where your answers can improve.
          </p>
          <div className="row">
            <Link className="btn" to="/register">
              Get started <ArrowRight />
            </Link>
            <Link className="btn white" to="/demo">
              <Play /> Try demo
            </Link>
          </div>
          <small>No card required · Practise face to face with Arun</small>
        </div>
        <div className="scene">
          <div className="orbit" />
          <Preview />
          <div className="float">
            <i>
              <Target />
            </i>
            <div>
              <b>Role-focused practice</b>
              <small>20 technical topics</small>
            </div>
          </div>
        </div>
      </main>
      <section id="how" className="wrap">
        <p className="eyebrow">How it works</p>
        <h2>From first draft to confident answer</h2>
        <div className="three">
          {[FileText, MessagesSquare, ChartNoAxesCombined].map((Icon, i) => (
            <article className="card" key={i}>
              <div className="between">
                <i>
                  <Icon />
                </i>
                <small>0{i + 1}</small>
              </div>
              <h3>
                {
                  [
                    "Set your direction",
                    "Take the interview",
                    "Learn from each round",
                  ][i]
                }
              </h3>
              <p>
                {
                  [
                    "Choose a role and review the skills pulled from your PDF.",
                    "Work through tailored questions, one at a time. Revisit any answer before finishing.",
                    "Explore feedback, spot missing details and compare your progress over time.",
                  ][i]
                }
              </p>
            </article>
          ))}
        </div>
      </section>
      <footer className="between wrap">
        <Logo />
        <small>Practice only · No hiring decisions</small>
      </footer>
    </div>
  );
}
function Auth({ page }: { page: string }) {
  const nav = useNavigate(),
    [error, err] = useState(""),
    [busy, set] = useState(false);
  const signup = page === "register",
    demo = page === "demo";
  return (
    <div className="auth">
      <div className="wrap">
        <Logo />
        <div className="split">
          <div className="hide">
            <p className="eyebrow">Your practice studio</p>
            <h2>
              Every great answer
              <br />
              starts with <em>practice.</em>
            </h2>
            <Wave />
          </div>
          <form
            className="card stack"
            onSubmit={async (e) => {
              e.preventDefault();
              if (demo) {
                if (!sessionStorage.demo) {
                  sessionStorage.removeItem("token");
                  sessionStorage.displayName = "Guest";
                  sessionStorage.demo = "connecting";
                }
                nav("/setup");
                return;
              }
              set(true);
              err("");
              try {
                const data = Object.fromEntries(new FormData(e.currentTarget));
                const result = await api<{ token: string; name: string }>(
                  signup ? "register" : "login", "POST", data,
                );
                closeGuest();
                sessionStorage.token = result.token;
                sessionStorage.displayName = result.name;
                nav("/dashboard");
              } catch (e: any) {
                err(e.message);
              } finally {
                set(false);
              }
            }}
          >
            <h2>
              {signup
                ? "Create your account"
                : demo
                  ? "Try a practice round"
                  : "Welcome back"}
            </h2>
            {demo ? (
              <>
                <p>Answer one project question and get instant feedback. This round runs in your tab. Your browser may process speech online.</p>
                <Link className="btn" to="/session/quick?call"><Mic /> Start voice demo</Link>
                <Link className="btn white" to="/session/quick?written"><FileText /> Try written demo</Link>
                <details>
                  <summary>Full guest workspace</summary>
                  <p>Choose a role while the server connects. Use fictional details. Guest data stays in the database until deleted and you cannot sign back in.</p>
                  <button disabled={busy}>{busy ? "Opening workspace..." : "Open guest workspace"}</button>
                </details>
              </>
            ) : (
              <>
                {signup && (
                  <label>
                    Your name
                    <input
                      name="name"
                      required
                      maxLength={50}
                      autoComplete="name"
                    />
                  </label>
                )}
                <label>
                  Email
                  <input
                    type="email"
                    name="email"
                    required
                    autoComplete="email"
                  />
                </label>
                <label>
                  Password
                  <input
                    type="password"
                    required
                    name="password"
                    minLength={10}
                    maxLength={72}
                    autoComplete={signup ? "new-password" : "current-password"}
                  />
                  {signup && (
                    <small>10+ characters including letters and numbers</small>
                  )}
                </label>
              </>
            )}
            <ErrorLine error={error} />
            {!demo && <button disabled={busy}>
              {busy ? "One moment..." : signup ? "Create account" : "Sign in"} <ArrowRight />
            </button>}
            <Link className="accent" to={signup ? "/login" : "/register"}>
              {signup ? "Already registered? Sign in" : "Create a new account"}
            </Link>
          </form>
        </div>
      </div>
    </div>
  );
}
const Chart = React.lazy(() => import("./Chart"));
function HistoryList({
  rows,
  refresh,
}: {
  rows: Session[];
  refresh: () => void;
}) {
  const [page, set] = useState(0);
  const pos = Math.min(page, Math.max(0, Math.ceil(rows.length / 6) - 1));
  return (
    <section className="card">
      <div className="between">
        <h3>Interview sessions</h3>
        <Link className="accent" to="/history">
          History <ArrowUpRight size={16} />
        </Link>
      </div>
      {!rows.length && (
        <p className="empty">Your saved interviews will appear here.</p>
      )}
      {rows.slice(pos * 6, pos * 6 + 6).map((s) => (
        <div className="entry" key={s.id}>
          <Link to={"/session/" + s.id}>
            <i>
              <MessagesSquare />
            </i>
            <div>
              <b>{s.role}</b>
              <small>
                {new Date(s.created).toLocaleDateString()} · {s.mode}
              </small>
            </div>
            <strong>
              {s.finished
                ? s.score == null
                  ? "Unscored"
                  : s.score + "/100"
                : "Resume"}
            </strong>
            <ChevronRight />
          </Link>
          <button
            className="link"
            onClick={async () => {
              if (confirm("Permanently delete this interview?"))
                try {
                  await api("sessions/" + s.id, "DELETE");
                  refresh();
                } catch (e: any) {
                  alert(e.message);
                }
            }}
          >
            Delete
          </button>
        </div>
      ))}
      {rows.length > 6 && (
        <div className="between">
          <button disabled={!pos} onClick={() => set(pos - 1)}>
            Previous
          </button>
          <button
            disabled={(pos + 1) * 6 >= rows.length}
            onClick={() => set(pos + 1)}
          >
            Next
          </button>
        </div>
      )}
    </section>
  );
}
function Dashboard({
  home,
  refresh,
  path,
}: {
  home: Home;
  refresh: () => void;
  path: string;
}) {
  const all = home.sessions,
    done = all.filter((s) => s.finished),
    [mode, choose] = useState("All");
  const scored = done.filter(
    (s) => s.score != null && (mode === "All" || s.mode === mode),
  );
  const analytics = path === "/analytics";
  const values = dims
    .map((k) => ({ key: k, n: average(scored.map((s) => metrics(s)[k])) }))
    .sort((a, b) => (b.n ?? -1) - (a.n ?? -1));
  const weak = values.filter((v) => v.n != null).at(-1);
  const groups = new Map<string, number[]>();
  scored.forEach((s) =>
    s.items.forEach(({ prompt, review: r }) => {
      if (r)
        groups.set(prompt.skill, [
          ...(groups.get(prompt.skill) || []),
          r.relevance,
        ]);
    }),
  );
  const skills = [...groups]
    .map(([k, v]) => ({ k, n: average(v)! }))
    .sort((a, b) => b.n - a.n);
  if (path === "/history")
    return (
      <>
        <h2>History</h2>
        <HistoryList rows={all} refresh={refresh} />
      </>
    );
  return (
    <>
      <div className="between">
        <div>
          <p className="eyebrow">{analytics ? "Your progress" : "Overview"}</p>
          <h2>
            {analytics
              ? "Performance analytics"
              : "Welcome, " + sessionStorage.displayName}
          </h2>
        </div>
        {analytics && (
          <select
            aria-label="Scoring mode"
            value={mode}
            onChange={(e) => choose(e.target.value)}
          >
            {["All", ...new Set(done.map((s) => s.mode))].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        )}
      </div>
      {!analytics && (
        <div className="banner">
          <div>
            <span className="row">
              <Sparkles size={18} /> Recommended practice
            </span>
            <h2>
              {weak ? "Focus on " + weak.key : "Ready for your first round?"}
            </h2>
            <p>
              {weak
                ? scored[0].items.find((i) => i.review)?.review?.next
                : "Start with a mixed round to discover your strengths."}
            </p>
            <Link
              className="btn white"
              to={
                "/setup?category=" +
                (weak?.key === "technical"
                  ? "Technical"
                  : weak
                    ? "Behavioral"
                    : "Mixed")
              }
            >
              Start interview <ArrowRight />
            </Link>
          </div>
          <Wave />
        </div>
      )}
      <div className="three">
        {[
          [MessagesSquare, "Completed", done.length],
          [
            Target,
            "Average score",
            scored.length ? average(scored.map((s) => s.score)) + "/100" : "—",
          ],
          [FileText, "Resume", home.resume ? "Uploaded" : "Add resume"],
        ].map(([Icon, t, v]: any, i) => (
          <Link
            className="card stat"
            key={t}
            to={["/history", "/analytics", "/resume"][i]}
          >
            <i>
              <Icon />
            </i>
            <div>
              <small>{t}</small>
              <h3>{v}</h3>
            </div>
          </Link>
        ))}
      </div>
      {!analytics && (
        <Link to="/lab" className="card between">
          <div className="row">
            <i>
              <Compass />
            </i>
            <div>
              <b>Role Lab</b>
              <small>Match a job description and build a targeted round</small>
            </div>
          </div>
          <ArrowRight />
        </Link>
      )}
      <div className="charts">
        <React.Suspense fallback={<p>Loading chart...</p>}><Chart data={scored} /></React.Suspense>
        <section className="card">
          <h3>Skill breakdown</h3>
          {values.map((v) => (
            <div key={v.key} className="bar">
              <div className="between">
                {label(v.key)}
                <b>{v.n ?? "—"}</b>
              </div>
              <progress max={100} value={v.n ?? 0} />
            </div>
          ))}
        </section>
      </div>
      {analytics ? (
        <section className="card stack">
          <h3>Topic relevance</h3>
          <p>
            {skills.length
              ? "Strongest cue match: " +
                skills[0].k +
                ". Practise next: " +
                skills.at(-1)?.k +
                "."
              : "Complete a scored answer to see topics."}
          </p>
          {skills.map((v) => (
            <div className="between" key={v.k}>
              {v.k}
              <b>{v.n}/100</b>
            </div>
          ))}
          <small>
            Completed count includes all modes. Averages exclude unscored
            answers and sessions. Filter by mode for comparable scores. Demo
            measures cues only.
          </small>
        </section>
      ) : (
        <HistoryList rows={all.slice(0, 3)} refresh={refresh} />
      )}
    </>
  );
}
function Shell() {
  const nav = useNavigate(),
    path = useLocation().pathname;
  const [connecting, setConnecting] = useState(sessionStorage.demo === "connecting");
  const [attempt, retry] = useState(0);
  const [home, set] = useState<Home | undefined>(() =>
    connecting || (sessionStorage.demo && ["/setup", "/written"].includes(path))
      ? { resume: false, ai: false, sessions: [] }
      : undefined,
  ),
    [error, err] = useState("");
  const refresh = () => {
    err("");
    api<Home>("home")
      .then(set)
      .catch((e) => err(e.message));
  };
  useEffect(() => {
    if (!connecting) return;
    let active = true;
    err("");
    connectGuest()
      .then(() => { if (active) setConnecting(false); })
      .catch((e) => { if (active) err(e.message); });
    return () => { active = false; };
  }, [connecting, attempt]);
  const initialLoad = React.useRef(!connecting);
  useEffect(() => {
    if (connecting) return;
    if (initialLoad.current || !["/setup", "/written"].includes(path)) refresh();
    initialLoad.current = false;
  }, [path, connecting]);
  const [dark, theme] = useState(localStorage.theme === "dark");
  useEffect(() => {
    localStorage.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <div className={"shell " + (dark ? "dark" : "")}>
      <aside>
        <Logo />
        <nav>
          {[
            LayoutDashboard,
            Mic,
            FileText,
            BrainCircuit,
            FileText,
            Compass,
            ChartNoAxesCombined,
            History,
          ].map((Icon, i) => (
            <NavLink
              key={i}
              to={
                [
                  "/dashboard",
                  "/setup",
                  "/written",
                  "/topics",
                  "/resume",
                  "/lab",
                  "/analytics",
                  "/history",
                ][i]
              }
            >
              <Icon />
              {
                [
                  "Dashboard",
                  "Spoken",
                  "Written",
                  "Topics",
                  "Resume",
                  "Role Lab",
                  "Analytics",
                  "History",
                ][i]
              }
            </NavLink>
          ))}
        </nav>
        <div className="account">
          <button className="link" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
            {dark ? "Light" : "Dark"} mode
          </button>
          <button
            className="link"
            onClick={async () => {
              try {
                if (sessionStorage.token) await api("logout", "POST");
              } finally {
                closeGuest();
                sessionStorage.clear();
                nav("/");
              }
            }}
          >
            <LogOut /> Sign out
          </button>
        </div>
      </aside>
      <div className="workspace">
        <div className="between top">
          <span className="pill">
            <BrainCircuit size={16} />
            {home?.ai && !sessionStorage.demo ? "AI available" : "Demo mode"}
          </span>
          <Link to="/setup" className="btn compact">
            <Plus /> New interview
          </Link>
        </div>
        <main className="stack">
          <ErrorLine error={error} />
          {connecting && (
            <div role="status" className="row">
              {error ? <button onClick={() => retry(attempt + 1)}>Reconnect</button> :
                <small>Connecting to the server. You can set up your interview now.</small>}
            </div>
          )}
          {connecting && ["/topics", "/resume", "/lab"].includes(path) ? null : home ? (
            <Routes>
              <Route path="/lab" element={<Lab home={home} />} />
              <Route path="/resume" element={<Profile refresh={refresh} />} />
              <Route path="/written" element={<Setup written home={home} />} />
              <Route path="/topics" element={<Topics home={home} />} />
              <Route path="/setup" element={<Setup home={home} />} />
              <Route path="/session/:id" element={<Studio key={path} />} />
              <Route
                path="*"
                element={
                  <Dashboard home={home} path={path} refresh={refresh} />
                }
              />
            </Routes>
          ) : (
            !error && "Loading…"
          )}
        </main>
      </div>
    </div>
  );
}
function App() {
  const path = useLocation().pathname;
  if (path === "/session/quick") return (
    <main className="wrap stack" style={{paddingBlock: 24}}>
      <div className="between"><Logo /><Link to="/demo">Exit demo</Link></div>
      <Studio quick />
    </main>
  );
  return path === "/" ? (
    <Landing />
  ) : ["/register", "/login", "/demo"].includes(path) ? (
    <Auth key={path} page={path.slice(1)} />
  ) : sessionStorage.token || sessionStorage.demo === "connecting" ? (
    <Shell />
  ) : (
    <Navigate to="/login" />
  );
}
createRoot(document.getElementById("root")!).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
