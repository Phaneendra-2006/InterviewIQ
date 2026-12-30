import { Comparison, Transcript } from "./lab";
import { FaceRoom } from "./FaceRoom";
import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  Clock3,
  CloudUpload,
  Check,
  ArrowLeft,
  Sparkles,
} from "lucide-react";
import { Home, Resume, Session, api, label, dims, metrics } from "./api";
import { Wave, ErrorLine } from "./widgets";
export function Profile({ refresh }: { refresh: () => void }) {
  const [resume, set] = useState<Resume>(),
    [error, err] = useState(""),
    [status, say] = useState(""),
    [progress, update] = useState(0);
  useEffect(() => {
    api<Resume>("resume")
      .then(set)
      .catch((e) => err(e.message));
  }, []);
  async function upload(file?: File) {
    if (!file) return;
    if (file.type !== "application/pdf" || file.size > 5242880)
      return err("Select a PDF up to 5 MB");
    if (resume && !confirm("Replace your current resume?")) return;
    const f = new FormData();
    f.append("file", file);
    err("");
    say("Reading PDF…");
    try {
      set(await api<Resume>("resume", "POST", f, update));
      say("Review the extracted details below.");
      refresh();
    } catch (e: any) {
      err(e.message);
      say("");
    } finally {
      update(0);
    }
  }
  return (
    <>
      <h2>Your resume</h2>
      <label
        className="drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          upload(e.dataTransfer.files[0]);
        }}
      >
        <CloudUpload size={36} />
        Drop a PDF here or browse
        <small>Searchable PDF · up to 5 MB · 10 pages</small>
        <input
          className="sr-only"
          type="file"
          accept="application/pdf"
          onChange={(e) => upload(e.target.files?.[0])}
        />
        {progress > 0 && <progress value={progress} max={100} />}
      </label>
      <ErrorLine error={error} />
      <b>{status}</b>
      {resume && (
        <div className="card stack">
          <h3>
            {Object.values(resume.fields).filter((s) => s.trim()).length} of 5
            sections populated
          </h3>
          <p>
            Local keyword and heading extraction can miss details. Correct the
            fields and remove sensitive information before using them.
          </p>
          <details>
            <summary>View extracted text</summary>
            <pre>{resume.source}</pre>
          </details>
          {Object.entries(resume.fields).map(([k, v]) => (
            <label key={k}>
              {label(k)}
              <textarea
                value={v}
                maxLength={2000}
                onChange={(e) => {
                  say("Unsaved changes");
                  set({
                    ...resume,
                    fields: { ...resume.fields, [k]: e.target.value },
                  });
                }}
              />
            </label>
          ))}
          <div className="between">
            <button
              onClick={async () => {
                try {
                  set(await api<Resume>("resume", "PUT", resume.fields));
                  say("Saved");
                  alert("Resume saved");
                } catch (e: any) {
                  err(e.message);
                }
              }}
            >
              Save changes
            </button>
            <button
              className="link"
              onClick={async () => {
                if (
                  confirm(
                    "Delete stored PDF and profile? Previous interviews remain.",
                  )
                )
                  try {
                    await api("resume", "DELETE");
                    set(undefined);
                    say("Deleted");
                    refresh();
                  } catch (e: any) {
                    err(e.message);
                  }
              }}
            >
              Remove resume
            </button>
          </div>
        </div>
      )}
    </>
  );
}
export function Setup({
  home,
  written = false,
}: {
  home: Home;
  written?: boolean;
}) {
  const nav = useNavigate(),
    [busy, set] = useState(false),
    [error, err] = useState("");
  const ai = home.ai && !sessionStorage.demo;
  const category =
    new URLSearchParams(location.search).get("category") || "Mixed";
  return (
    <>
      <div>
        <p className="eyebrow">New session</p>
        <h2>{written ? "Written interview" : "Spoken interview"}</h2>
        {!written && (
          <p>
            Starting speaks the first question, listens through your microphone
            and scores automatically after the final reply. Your browser may
            process audio online.
          </p>
        )}
        <Link className="accent" to="/lab">
          Match a job description in Role Lab →
        </Link>
      </div>
      <form
        className="card stack"
        onSubmit={async (e) => {
          e.preventDefault();
          set(true);
          err("");
          const d = Object.fromEntries(new FormData(e.currentTarget));
          try {
            const s = await api<Session>("sessions", "POST", {
              ...d,
              count: Number(d.count),
              resume: !!d.resume,
              ai: !!d.ai,
            });
            nav("/session/" + s.id + (written ? "?written" : "?call"));
          } catch (e: any) {
            err(e.message);
          } finally {
            set(false);
          }
        }}
      >
        {!written && (
          <label>
            3D interviewer
            <select
              defaultValue={localStorage.host || "male"}
              onChange={(e) => (localStorage.host = e.target.value)}
            >
              <option value="male">Arun</option>
              <option value="female">Mira</option>
            </select>
          </label>
        )}
        <label>
          Target role
          <input
            name="role"
            defaultValue={sessionStorage.demo ? "Backend developer" : ""}
            required
            maxLength={90}
            placeholder="e.g. Software engineer"
          />
        </label>
        <div className="two">
          {Object.entries({
            level: ["Student", "Junior", "Mid-level", "Senior"],
            category: ["Mixed", "Technical", "Behavioral", "HR"],
            difficulty: ["Medium", "Easy", "Hard"],
            count: ["3", "1", "2", "4", "5", "6"],
          }).map(([k, options]) => (
            <label key={k}>
              {k === "count"
                ? "Questions"
                : k === "level"
                  ? "Experience"
                  : label(k)}
              <select
                name={k}
                defaultValue={k === "category" ? category : options[0]}
              >
                {options.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
        <label>
          Job description · optional
          <textarea
            name="description"
            placeholder="Paste responsibilities and required skills…"
            maxLength={3000}
          />
        </label>
        {home.resume ? (
          <label className="row">
            <input type="checkbox" name="resume" />
            Use my saved resume fields
          </label>
        ) : (
          <Link className="accent" to="/resume">
            Upload a resume for more context ↗
          </Link>
        )}
        {ai ? (
          <label className="row">
            <input type="checkbox" name="ai" />
            Use AI and send my role, job description, selected resume fields and
            answers to the configured provider
          </label>
        ) : (
          <p className="notice">
            Demo mode uses local prompts and writing cues. Technical accuracy is
            not assessed.
          </p>
        )}
        <ErrorLine error={error} />
        <button disabled={busy}>
          {busy
            ? "Preparing questions…"
            : written
              ? "Start writing"
              : "Start voice interview"}{" "}
          <ArrowRight />
        </button>
      </form>
    </>
  );
}
function Timer({ start }: { start: string }) {
  const [time, tick] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const seconds = Math.max(0, Math.floor((time - Date.parse(start)) / 1000));
  return (
    <span className="row">
      <Clock3 size={16} />
      {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
    </span>
  );
}
export function Studio({ quick = false }: { quick?: boolean }) {
  const [written, mode] = useState(location.search.includes("written"));
  const [recording, setRecording] = useState(false);
  const { id: sessionId } = useParams();
  const id = quick ? "quick" : sessionId,
    path = "sessions/" + id;
  const [s, set] = useState<Session>(),
    [index, go] = useState(0),
    [a, write] = useState(""),
    [error, err] = useState(""),
    [busy, wait] = useState(false),
    [rated, rate] = useState(false);
  useEffect(() => {
    api<Session>(path)
      .then((v) => {
        set(v);
        const n = Math.max(
          0,
          v.items.findIndex((i) => !i.answer),
        );
        go(n);
        write(v.items[n].answer);
      })
      .catch((e) => err(e.message));
  }, []);
  if (!s)
    return error ? <ErrorLine error={error} /> : <p>Opening interview…</p>;
  const count = s.items.length,
    item = s.items[index];
  async function move(n: number) {
    if (!s || recording) return;
    wait(true);
    err("");
    try {
      let v = s;
      if (item && item.answer !== a)
        v = await api<Session>(path + "/" + index, "PUT", { answer: a });
      if (n > count) v = await api<Session>(path + "/finish", "POST");
      set(v);
      go(n);
      write(v.items[n]?.answer || "");
      window.scrollTo(0, 0);
    } catch (e: any) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <div className="between">
        <div>
          <p className="eyebrow">
            {s.mode} · {s.finished ? "Feedback" : "Interview studio"}
          </p>
          <h2>{s.role}</h2>
        </div>
        {!s.finished && <Timer start={s.created} />}
      </div>
      <ErrorLine error={error} />
      {s.finished ? (
        <>
          {!quick && <Comparison s={s} />}
          <div className="banner">
            <div>
              <p>Overall score</p>
              <h2>{s.score == null ? "Unscored" : s.score + " / 100"}</h2>
              <span>
                {s.items.filter((i) => i.review).length} of {count} answers
                assessed
              </span>
            </div>
            <Wave />
          </div>
          <p className="notice">
            Practice estimates only. These scores do not predict hiring
            outcomes.{" "}
            {s.mode !== "AI" &&
              "Demo checks word cues and structure, without judging accuracy. Rewrites are fill-in templates."}
          </p>
          <div className="two">
            {dims.map((k) => (
              <div className="card between" key={k}>
                {label(k)}
                <b>{metrics(s)[k] ?? "Not assessed"}</b>
              </div>
            ))}
          </div>
          {s.items.map(({ prompt, answer, review: r }, i) => (
            <section className="card stack" key={i}>
              <p className="eyebrow">
                {i + 1} · {prompt.skill}
              </p>
              <h3>{prompt.question}</h3>
              <Transcript value={answer} />
              {r ? (
                <>
                  <p>{r.explanation}</p>
                  <div className="two">
                    {["strength", "weakness", "missing", "next"].map((k, j) => (
                      <div key={k}>
                        <b>
                          {
                            [
                              "Strength",
                              "Gap",
                              "Missing concepts",
                              "Next step",
                            ][j]
                          }
                        </b>
                        <p>{r[k as "next"]}</p>
                      </div>
                    ))}
                  </div>
                  <div className="notice">
                    <b>Stronger answer</b>
                    <p>{r.improved}</p>
                  </div>
                </>
              ) : (
                <p>No answer to assess.</p>
              )}
            </section>
          ))}
          {quick ? <Link className="btn" to="/demo">Practice again</Link> : <div className="row">
            {rated ? (
              "Feedback recorded"
            ) : (
              <>
                Was this helpful?
                {["Yes", "No"].map((v, i) => (
                  <button
                    key={v}
                    className="white"
                    onClick={async () => {
                      try {
                        await api(path + "/rating?helpful=" + !i, "PUT");
                        rate(true);
                      } catch (e: any) {
                        err(e.message);
                      }
                    }}
                  >
                    {v}
                  </button>
                ))}
              </>
            )}
            <Link to="/analytics" className="accent">
              View analytics →
            </Link>
          </div>}
        </>
      ) : (
        <fieldset className="stack" disabled={busy}>
          <div className="between">
            <div className="row">
              {s.items.map((v, i) => (
                <button
                  disabled={recording}
                  className={"num " + (i === index ? "" : "white")}
                  key={i}
                  onClick={() => move(i)}
                >
                  {v.answer && index !== i ? <Check /> : i + 1}
                </button>
              ))}
            </div>
            <button
              disabled={recording}
              className="link"
              onClick={() => move(count)}
            >
              Review & end
            </button>
          </div>
          <progress max={count} value={Math.min(index + 1, count)} />
          {item && (
            <button
              className="link"
              disabled={recording}
              onClick={() => mode(!written)}
            >
              {written ? "Switch to spoken" : "Switch to writing"}
            </button>
          )}
          {item && !written && (
            <FaceRoom
              session={s}
              index={index}
              answer={a}
              write={write}
              setRecording={setRecording}
              advance={(v, n) => {
                set(v);
                go(n);
                write(v.items[n]?.answer || "");
                if (n >= v.items.length) window.scrollTo(0, 0);
              }}
            />
          )}
          {item && !written ? null : item ? (
            <>
              <div className="card stack">
                <p className="eyebrow">
                  Question {index + 1} of {count} · {item.prompt.category} ·{" "}
                  {item.prompt.difficulty}
                </p>
                <h3>{item.prompt.question}</h3>
                <label>
                  Your answer
                  <textarea
                    readOnly={recording}
                    className="answer"
                    placeholder="Describe your approach, reasoning and result…"
                    value={a}
                    maxLength={2500}
                    onChange={(e) => write(e.target.value)}
                  />
                </label>
                <small>
                  {a.length} / 2500 · Saved when you change questions or review
                </small>
              </div>
              <div className="between">
                <button
                  className="white"
                  disabled={!index || recording}
                  onClick={() => move(index - 1)}
                >
                  <ArrowLeft /> Back
                </button>
                <button disabled={recording} onClick={() => move(index + 1)}>
                  {index === count - 1 ? "Review answers" : "Save & next"}{" "}
                  <ArrowRight />
                </button>
              </div>
            </>
          ) : (
            <>
              <h3>Review your answers</h3>
              {s.items.map((v, i) => (
                <div className="card" key={i}>
                  <b>{v.prompt.question}</b>
                  <p>{v.answer || "Skipped · unscored"}</p>
                  <button className="link" onClick={() => move(i)}>
                    Edit answer
                  </button>
                </div>
              ))}
              <button
                onClick={() => {
                  if (
                    confirm(
                      "Finish and lock your answers? Skipped questions are excluded.",
                    )
                  )
                    move(count + 1);
                }}
              >
                <Sparkles />
                {busy ? "Reviewing…" : "Finish interview"}
              </button>
            </>
          )}
        </fieldset>
      )}
    </>
  );
}
