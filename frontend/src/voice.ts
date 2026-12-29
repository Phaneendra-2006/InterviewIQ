// Each turn owns exactly one recognizer. Speech playback always finishes first.
export function listen(
  lang: string,
  signal: AbortSignal,
  display: (s: string) => void,
  delay: number,
) {
  return new Promise<string>((resolve, reject) => {
    const Rec =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;
    if (!Rec) {
      reject(
        Error(
          "Voice recognition is unavailable. Use a compatible Chrome browser or type below.",
        ),
      );
      return;
    }
    let parts: string[] = [],
      mic: any,
      timer = 0,
      watch = 0,
      done = false,
      retries = 0,
      base = 0;
    const text = () => parts.join(" ").trim();
    function stop(error?: Error) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      clearTimeout(watch);
      signal.removeEventListener("abort", cancel);
      mic?.abort();
      if (error) reject(error);
      else resolve(text());
    }
    function cancel() {
      stop(Error("Paused"));
    }
    signal.addEventListener("abort", cancel, { once: true });
    function start() {
      if (done) return;
      const rec = (mic = new Rec());
      rec.lang = lang;
      rec.continuous = true;
      rec.interimResults = true;
      base = parts.length;
      rec.onresult = (e: any) => {
        if (done || rec !== mic) return;
        parts.length = base;
        for (let i = 0; i < e.results.length; i++)
          parts.push(e.results[i][0].transcript.trim());
        display(text());
        clearTimeout(timer);
        if (text()) timer = window.setTimeout(() => stop(), delay);
      };
      rec.onerror = (e: any) => {
        if (rec === mic && e.error !== "no-speech")
          stop(
            Error(
              "Microphone: " +
                e.error +
                ". Check permissions and network or type below.",
            ),
          );
      };
      rec.onend = () => {
        if (done || mic !== rec) return;
        if (++retries > 12) {
          stop(Error("Listening stopped. Check your microphone and restart."));
          return;
        }
        window.setTimeout(start, 180);
      };
      try {
        rec.start();
      } catch {
        stop(Error("Cannot start speech recognition."));
      }
    }
    watch = window.setTimeout(
      () =>
        text()
          ? stop()
          : stop(Error("No speech detected. Restart when ready.")),
      120000,
    );
    start();
  });
}
export function speak(
  text: string,
  lang: string,
  signal: AbortSignal,
  female: boolean,
  sync: (offset: number) => void,
) {
  return new Promise<void>((resolve, reject) => {
    if (!window.speechSynthesis) {
      reject(Error("This browser has no speech playback."));
      return;
    }
    const msg = new SpeechSynthesisUtterance(text);
    msg.lang = lang;
    msg.onstart = () => sync(0);
    msg.onboundary = (e) => {
      if (!signal.aborted) sync(e.charIndex);
    };
    msg.rate = 0.96;
    const voices = speechSynthesis.getVoices().filter((v) => v.lang === lang);
    msg.voice =
      speechSynthesis
        .getVoices()
        .find(
          (v) =>
            v.lang.startsWith("en") &&
            (female
              ? /Zira|Samantha|Hazel|Neerja|Heera|Aria|Jenny|Sonia/i
              : /David|Mark|Guy|Ravi|Rishi|Prabhat|Daniel|James|George/i
            ).test(v.name),
        ) ||
      voices.find((v) => v.localService) ||
      voices[0] ||
      null;
    function cancel() {
      speechSynthesis.cancel();
      reject(Error("Paused"));
    }
    signal.addEventListener("abort", cancel, { once: true });
    msg.onend = () => {
      signal.removeEventListener("abort", cancel);
      resolve();
    };
    msg.onerror = () => {
      signal.removeEventListener("abort", cancel);
      reject(Error("Voice playback failed. Check browser speech settings."));
    };
    speechSynthesis.speak(msg);
  });
}
