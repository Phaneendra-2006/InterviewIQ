import React, { useState, useEffect, useRef } from "react";
import {
  Phone,
  PhoneOff,
  Video,
  VideoOff,
  UserRound,
  Volume2,
} from "lucide-react";
import { Session, api } from "./api";
import { listen, speak } from "./voice";
import { connectAvatar } from "./avatar";
import "./room.css";

const Host3D = React.lazy(() => import("./Host3D"));

type Props = {
  session: Session;
  index: number;
  answer: string;
  write: (s: string) => void;
  advance: (s: Session, n: number) => void;
  setRecording: (v: boolean) => void;
};

export function FaceRoom({
  session,
  index,
  answer,
  write,
  advance,
  setRecording,
}: Props) {
  const clock = useRef({ text: "", at: 0, offset: 0, playing: false });
  const [female, setFemale] = useState(localStorage.host === "female");
  const [audioOnly, audio] = useState(false);
  const [camera, showCamera] = useState(false),
    [live, showLive] = useState(false),
    [busy, lock] = useState(false);
  const [phase, status] = useState("Ready"),
    [notice, warn] = useState(""),
    [caption, display] = useState(""),
    [draft, transcribe] = useState("");
  const [language, select] = useState("en-IN"),
    [delay, pause] = useState(3500),
    [available, allow] = useState(false),
    [videoMode, enable] = useState(false);
  const self = useRef<HTMLVideoElement>(null),
    remote = useRef<HTMLVideoElement>(null),
    controller = useRef<AbortController | null>(null);
  const cameraStream = useRef<MediaStream | null>(null),
    alive = useRef(true);
  function closeCamera() {
    const media = cameraStream.current;
    cameraStream.current = null;
    media?.getTracks().forEach((t) => {
      t.onended = null;
      t.stop();
    });
    if (self.current) self.current.srcObject = null;
    showCamera(false);
  }
  async function openCamera() {
    lock(true);
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      if (!alive.current || !self.current) {
        media.getTracks().forEach((t) => t.stop());
        return;
      }
      cameraStream.current = media;
      self.current.srcObject = media;
      media.getVideoTracks()[0].onended = closeCamera;
      showCamera(true);
    } catch {
      warn(
        "Camera unavailable. Check permissions and use localhost or HTTPS. Voice still works without video.",
      );
    } finally {
      lock(false);
    }
  }
  function stop() {
    clock.current.playing = false;
    const call = controller.current;
    controller.current = null;
    call?.abort();
    setRecording(false);
    showLive(false);
    status("Ready");
    transcribe("");
    display("");
  }
  useEffect(() => {
    alive.current = true;
    if (location.search.includes("call")) {
      window.history.replaceState(window.history.state, "", location.pathname);
      void start();
    }
    if (session.id !== "quick") api<{ available: boolean }>("avatar")
      .then((r) => {
        if (alive.current) allow(r.available);
      })
      .catch(() => {});
    function release() {
      stop();
      closeCamera();
    }
    window.addEventListener("pagehide", release);
    return () => {
      alive.current = false;
      release();
      window.removeEventListener("pagehide", release);
    };
  }, []);
  async function start(readOnly = false) {
    if (controller.current) return;
    const call = new AbortController(),
      signal = call.signal;
    controller.current = call;
    setRecording(true);
    warn("");
    let avatar: Awaited<ReturnType<typeof connectAvatar>> | undefined;
    const say = async (q: string) => {
      signal.throwIfAborted();
      display(q);
      status("Speaking");
      if (avatar) {
        try {
          await avatar.say(q);
          return;
        } catch {
          signal.throwIfAborted();
          avatar.close();
          avatar = undefined;
          showLive(false);
          warn(
            "Video connection lost. Using local animation and browser voice.",
          );
        }
      }
      try {
        await speak(q, language, signal, female, (offset) => {
          clock.current = {
            text: q,
            at: performance.now(),
            offset,
            playing: true,
          };
        });
      } finally {
        clock.current.playing = false;
      }
    };
    const hear = async (prefix: string) => {
      await new Promise((r) => setTimeout(r, 400));
      signal.throwIfAborted();
      status("Listening");
      transcribe("");
      const result = await listen(
        language,
        signal,
        (t) => {
          transcribe(t);
          write((prefix + t).slice(0, 2500));
        },
        delay,
      );
      signal.throwIfAborted();
      transcribe("");
      if ((prefix + result).length > 2500)
        throw Error(
          "Answer limit reached. Review the retained text before continuing.",
        );
      return prefix + result;
    };
    try {
      if (videoMode && available && remote.current) {
        status("Connecting");
        try {
          avatar = await connectAvatar(remote.current, signal);
          showLive(true);
        } catch {
          signal.throwIfAborted();
          warn(
            "Live avatar unavailable. Using local animation and browser voice.",
          );
        }
      }
      if (readOnly) {
        await say(session.items[index].prompt.question);
        return;
      }
      let current = session;
      for (let n = index; n < session.items.length; n++) {
        const row = current.items[n];
        if (n !== index && row.answer.trim()) continue;
        const path = "sessions/" + session.id + "/" + n;
        const prior = n === index ? answer.trim() : "";
        const marker = "\n\nFollow-up: ";
        let full = prior;
        if (!prior.includes(marker)) {
          await say(row.prompt.question);
          const initial = await hear(prior ? prior + " " : "");
          status("Thinking");
          const probe = await api<{ question: string; source: string }>(
            path + "/follow-up",
            "POST",
            { answer: initial },
          );
          signal.throwIfAborted();
          if (initial.length + probe.question.length + 40 > 2500)
            throw Error("Make this answer shorter before adding a follow-up.");
          full = initial + marker + probe.question + "\nReply: ";
          if (probe.source === "Local" && session.mode === "AI")
            warn("AI follow-up unavailable. Using a local prompt.");
        }
        const follow = full.split(marker).at(-1)!.split("\nReply:")[0];
        await say(follow);
        const combined = await hear(full.endsWith(" ") ? full : full + " ");
        status("Saving");
        current = await api<Session>(path, "PUT", { answer: combined });
        signal.throwIfAborted();
        let next = n + 1;
        while (next < current.items.length && current.items[next].answer.trim())
          next++;
        if (next === current.items.length) {
          status("Scoring");
          current = await api<Session>(
            "sessions/" + session.id + "/finish",
            "POST",
          );
          signal.throwIfAborted();
          stop();
          advance(current, next);
          return;
        }
        advance(current, next);
        write("");
      }
    } catch (e: any) {
      if (!signal.aborted)
        warn(e.message || "Call interrupted. Check your microphone.");
    } finally {
      if (controller.current === call) stop();
    }
  }
  const active = phase !== "Ready" || !!controller.current;
  return (
    <section className="room">
      <div className="stage">
        <div className="speaker">
          {!live &&
            (audioOnly ? (
              <div style={{ color: "white" }}>Audio interview · {phase}</div>
            ) : (
              <React.Suspense fallback={<span>Joining...</span>}><Host3D clock={clock} female={female} /></React.Suspense>
            ))}
          <video
            ref={remote}
            autoPlay
            playsInline
            className="portrait"
            style={{ opacity: live ? 1 : 0 }}
          />
          <span className="nameplate">
            <span className="dot" />
            {live
              ? "Live AI video"
              : audioOnly
                ? "Voice"
                : female
                  ? "Mira · 3D"
                  : "Arun · 3D"}{" "}
            · {phase}
          </span>
        </div>
        <div className="self">
          <video ref={self} muted autoPlay playsInline hidden={!camera} />
          {!camera && (
            <div className="identity">
              <UserRound size={44} />
              <b>Camera off</b>
            </div>
          )}
          <span className="nameplate">
            You · {phase === "Listening" ? "Mic on" : "Mic off"}
          </span>
        </div>
      </div>
      <div className="controls row">
        <button
          className="white"
          onClick={() =>
            document.fullscreenElement
              ? document.exitFullscreen()
              : document.querySelector(".room")?.requestFullscreen?.()
          }
        >
          Full screen
        </button>
        <button
          className="white"
          disabled={live}
          onClick={() => audio(!audioOnly)}
        >
          {audioOnly ? "Show host" : "Audio only"}
        </button>
        {active ? (
          <button className="recording" onClick={stop}>
            <PhoneOff />
            Pause call
          </button>
        ) : (
          <>
            <button onClick={() => start()}>
              <Phone />
              Start call
            </button>
            <button className="white" onClick={() => start(true)}>
              <Volume2 />
              Read only
            </button>
          </>
        )}
        <button
          className="white"
          disabled={busy}
          onClick={camera ? closeCamera : openCamera}
        >
          {camera ? <VideoOff /> : <Video />}
          {camera ? "Turn camera off" : "Enable camera"}
        </button>
        <select
          aria-label="Speech language"
          disabled={active}
          value={language}
          onChange={(e) => select(e.target.value)}
        >
          <option value="en-IN">English · India</option>
          <option value="en-GB">English · UK</option>
          <option value="en-US">English · US</option>
        </select>
        <select
          aria-label="Pause before next turn"
          disabled={active}
          value={delay}
          onChange={(e) => pause(Number(e.target.value))}
        >
          <option value="2000">2s pause</option>
          <option value="3500">3.5s pause</option>
          <option value="6000">6s pause</option>
        </select>
      </div>
      {available && (
        <label className="row">
          <input
            type="checkbox"
            checked={videoMode}
            disabled={active}
            onChange={(e) => enable(e.target.checked)}
          />
          Live Azure video · sends spoken prompts to Azure and may incur charges
        </label>
      )}
      {active && (
        <div className="notice" role="status">
          <b>{phase}</b>
          <p>
            {draft ||
              (phase === "Listening"
                ? "Your turn. Pause to finish your answer."
                : phase + "…")}
          </p>
        </div>
      )}
      {notice && (
        <div className="error" role="alert">
          {notice}
        </div>
      )}
      <small>
        Hands-free saves each answer and one follow-up automatically. Scoring is
        automatic. Browser speech may use online services. Camera preview stays
        local.
      </small>
    </section>
  );
}
