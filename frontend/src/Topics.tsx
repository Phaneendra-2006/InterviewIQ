import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api, Home, Session } from "./api";
type Guide = {
  topic: string;
  question: string;
  aliases: string;
  cues: string;
  guidance: string;
};
export function Topics({ home }: { home: Home }) {
  const [all, set] = useState<Guide[]>([]),
    [term, search] = useState(""),
    [busy, lock] = useState(false),
    [error, err] = useState(""),
    [ai, enable] = useState(false);
  const nav = useNavigate();
  useEffect(() => {
    api<Guide[]>("topics")
      .then(set)
      .catch((e) => err(e.message));
  }, []);
  async function start(g: Guide, mode: string) {
    lock(true);
    try {
      const s = await api<Session>("drills", "POST", {
        role: g.topic,
        topics: [g.topic],
        ai,
      });
      nav("/session/" + s.id + "?" + mode);
    } catch (e: any) {
      err(e.message);
      lock(false);
    }
  }
  const rows = all.filter((g) =>
    (g.topic + " " + g.aliases + " " + g.question)
      .toLowerCase()
      .includes(term.trim().toLowerCase()),
  );
  return (
    <>
      <div>
        <p className="eyebrow">Practice library</p>
        <h2>Explore career topics</h2>
        <p>
          Choose a topic for a focused interview or open the study notes first.
        </p>
      </div>
      <label>
        Search {all.length} topics
        <input
          type="search"
          value={term}
          onChange={(e) => search(e.target.value)}
          placeholder="Try accounting, Python, HR or sales"
        />
      </label>
      {home.ai && !sessionStorage.demo && (
        <label>
          <input
            type="checkbox"
            checked={ai}
            onChange={(e) => enable(e.target.checked)}
          />{" "}
          Use AI and send the topic and answers to the provider
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      {!rows.length && all.length > 0 && (
        <p>No matching topic. Try a broader term.</p>
      )}
      <div className="two">
        {rows.map((g) => (
          <article className="card stack" key={g.topic}>
            <h3>{g.topic}</h3>
            <p>{g.cues.split("|").join(" · ")}</p>
            <details>
              <summary>Study notes and sample question</summary>
              <b>{g.question}</b>
              <p>{g.guidance}</p>
            </details>
            <div className="row">
              <button disabled={busy} onClick={() => start(g, "call")}>
                Speak
              </button>
              <button
                disabled={busy}
                className="white"
                onClick={() => start(g, "written")}
              >
                Write
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
