import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  CircleDashed,
  Compass,
  Printer,
  Repeat2,
  FileDown,
  ScanSearch,
} from "lucide-react";
import { api, Home, Session, dims, metrics, label } from "./api";
import { ErrorLine } from "./widgets";
import "./lab.css";

type Finding = {
  topic: string;
  matchedTerm: string;
  covered: boolean;
  example: string;
  guidance: string;
};
type Fit = { resume: boolean; findings: Finding[] };

export function Lab({ home }: { home: Home }) {
  const [role, setRole] = useState(""),
    [description, setDescription] = useState(""),
    [fit, result] = useState<Fit>(),
    [chosen, pick] = useState<string[]>([]),
    [busy, wait] = useState(false),
    [error, err] = useState(""),
    [ai, useAI] = useState(false);
  const nav = useNavigate();
  function reset() {
    result(undefined);
    err("");
    pick([]);
  }
  async function analyze() {
    wait(true);
    reset();
    try {
      const data = await api<Fit>("role-fit", "POST", { role, description });
      result(data);
      const gaps = data.findings.filter((f) => !f.covered);
      pick(
        (gaps.length ? gaps : data.findings).slice(0, 3).map((f) => f.topic),
      );
    } catch (e: any) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  async function drill() {
    wait(true);
    err("");
    try {
      const s = await api<Session>("drills", "POST", {
        role,
        topics: chosen,
        ai,
      });
      nav("/session/" + s.id);
    } catch (e: any) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  const total = fit?.findings.length || 0;
  const found = fit?.findings.filter((f) => f.covered).length || 0;
  return (
    <>
      <div>
        <p className="eyebrow">Role lab</p>
        <h2>What should you practise next?</h2>
      </div>
      <div className="labgrid">
        <form
          className="card stack"
          onSubmit={(e) => {
            e.preventDefault();
            analyze();
          }}
        >
          <div className="between">
            <h3>Job description</h3>
            <button
              type="button"
              className="link accent"
              disabled={busy}
              onClick={() => {
                reset();
                setRole("Backend engineer");
                setDescription(
                  "Build REST APIs in Java and Spring Boot. Optimize SQL queries, deploy with Docker and maintain CI/CD pipelines.",
                );
              }}
            >
              Use example
            </button>
          </div>
          <label>
            Target role
            <input
              required
              maxLength={90}
              value={role}
              disabled={busy}
              placeholder="Backend engineer"
              onChange={(e) => {
                reset();
                setRole(e.target.value);
              }}
            />
          </label>
          <label>
            Requirements
            <textarea
              value={description}
              disabled={busy}
              required
              maxLength={3000}
              placeholder="Paste the responsibilities and technical requirements…"
              onChange={(e) => {
                reset();
                setDescription(e.target.value);
              }}
            />
          </label>
          <button disabled={busy}>
            <ScanSearch /> {busy ? "Working…" : "Find practice topics"}
          </button>
        </form>
        <section className="labaside stack">
          <span className="row">
            <Compass /> Resume coverage
          </span>
          {fit?.resume && total > 0 ? (
            <>
              <div
                className="ring"
                style={{
                  background:
                    "conic-gradient(#bfaaff " +
                    (found / total) * 360 +
                    "deg,#ffffff20 0deg)",
                }}
              >
                <b>{Math.round((found / total) * 100)}%</b>
              </div>
              <h3>
                {found} of {total} topics mentioned
              </h3>
              <p>
                Based on your saved fields. A missing mention is an opportunity
                to check your evidence.
              </p>
            </>
          ) : (
            <>
              <h3>
                {!home.resume
                  ? "Bring your resume into the conversation."
                  : "Find the overlap between your resume and the role."}
              </h3>
              <p>
                We look for terms from 45 career topics, then retrieve questions
                and coaching notes. This is a keyword check, not a hiring
                prediction.
              </p>
            </>
          )}
          <Link to="/resume" className="accent">
            {home.resume ? "Review saved fields" : "Add resume"}{" "}
            <ArrowRight size={17} />
          </Link>
        </section>
      </div>
      <ErrorLine error={error} />
      {fit &&
        (total ? (
          <>
            <div className="between">
              <div>
                <h3>Build a focused round</h3>
                <p>
                  Select up to six topics. Each adds one technical question.
                </p>
              </div>
              <span className="pill">{chosen.length} selected</span>
            </div>
            <div className="two">
              {fit.findings.map((f) => {
                const active = chosen.includes(f.topic);
                return (
                  <article
                    key={f.topic}
                    className={"card topic " + (active ? "chosen" : "")}
                  >
                    <label className="row">
                      <input
                        type="checkbox"
                        checked={active}
                        disabled={busy || (!active && chosen.length >= 6)}
                        onChange={() =>
                          pick(
                            active
                              ? chosen.filter((t) => t !== f.topic)
                              : [...chosen, f.topic],
                          )
                        }
                      />
                      <b>{f.topic}</b>
                    </label>
                    <small className="row">
                      {f.covered ? (
                        <CheckCircle2 size={16} />
                      ) : (
                        <CircleDashed size={16} />
                      )}
                      Job term “{f.matchedTerm}” ·{" "}
                      {fit.resume
                        ? f.covered
                          ? "In resume"
                          : "No resume mention"
                        : "Resume not added"}
                    </small>
                    <details>
                      <summary>Preview question and rubric</summary>
                      <p>{f.example}</p>
                      <p>
                        <b>Look for</b> {f.guidance}
                      </p>
                    </details>
                  </article>
                );
              })}
            </div>
            <div className="card between labaction">
              <div>
                <b>{role}</b>
                <small>Technical · Medium · {chosen.length} questions</small>
              </div>
              {home.ai && !sessionStorage.demo && (
                <label className="row">
                  <input
                    type="checkbox"
                    checked={ai}
                    onChange={(e) => useAI(e.target.checked)}
                  />
                  Send role, rubrics and answers to AI
                </label>
              )}
              <button disabled={busy || !chosen.length} onClick={drill}>
                Start targeted round <ArrowRight />
              </button>
            </div>
          </>
        ) : (
          <div className="notice">
            No supported terms detected. Try adding specific tools or{" "}
            <Link to="/setup" className="accent">
              start a general interview →
            </Link>
          </div>
        ))}
    </>
  );
}

export function Comparison({ s }: { s: Session }) {
  const [prior, previous] = useState<Session>(),
    [error, err] = useState(""),
    [busy, wait] = useState(false);
  const nav = useNavigate();
  useEffect(() => {
    if (s.previousId)
      api<Session>("sessions/" + s.previousId)
        .then(previous)
        .catch(() => err("Previous attempt is unavailable."));
  }, [s.previousId]);
  const now = metrics(s),
    before = prior && metrics(prior);
  const comparable =
    prior &&
    s.mode === prior.mode &&
    s.items.every((item, i) => !!item.review === !!prior.items[i]?.review);
  async function retry() {
    wait(true);
    err("");
    try {
      const fresh = await api<Session>("sessions/" + s.id + "/retry", "POST");
      nav("/session/" + fresh.id);
    } catch (e: any) {
      err(e.message);
    } finally {
      wait(false);
    }
  }
  function download() {
    const data = new Blob([JSON.stringify(s, null, 2)], {
      type: "application/json",
    });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(data);
    a.download = "InterviewIQ-" + s.id.slice(0, 8) + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return (
    <>
      <div className="row reportTools">
        <button disabled={busy} onClick={retry}>
          <Repeat2 />
          Retry same questions
        </button>
        <button className="white" onClick={() => window.print()}>
          <Printer />
          Print / PDF
        </button>
        <button className="white" onClick={download}>
          <FileDown />
          Export JSON
        </button>
      </div>
      <ErrorLine error={error} />
      {prior && (
        <section className="card stack">
          <div className="between">
            <h3>Attempt comparison</h3>
            <Link to={"/session/" + prior.id} className="accent">
              Previous attempt ↗
            </Link>
          </div>
          {comparable ? (
            <>
              <small>
                Same main questions and scoring mode. Follow-ups may differ.
              </small>
              {["Overall", ...dims].map((k) => {
                const first = k === "Overall" ? prior.score : before![k],
                  last = k === "Overall" ? s.score : now[k];
                const delta =
                  first == null || last == null ? null : last - first;
                return (
                  <div key={k} className="compare">
                    <b>{label(k)}</b>
                    <span>
                      {first ?? "—"} → {last ?? "—"}
                    </span>
                    <strong>
                      {delta == null
                        ? "Unscored"
                        : (delta > 0 ? "+" : "") + delta + " pts"}
                    </strong>
                  </div>
                );
              })}
            </>
          ) : (
            <p>
              Scoring mode or answered questions changed, so a score difference
              would be misleading.
            </p>
          )}
        </section>
      )}
    </>
  );
}

export function Transcript({ value }: { value: string }) {
  const [main, rest] = value.split("\n\nFollow-up: ");
  const [question, reply] = (rest || "").split("\nReply: ");
  return (
    <>
      <blockquote>{main || "Skipped"}</blockquote>
      {rest && (
        <div className="exchange">
          <small>Follow-up</small>
          <b>{question}</b>
          <p>{reply}</p>
        </div>
      )}
    </>
  );
}
