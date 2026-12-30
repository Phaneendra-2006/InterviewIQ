export type Review = {
  technical: number | null;
  communication: number;
  relevance: number;
  clarity: number;
  explanation: string;
  strength: string;
  weakness: string;
  missing: string;
  improved: string;
  next: string;
  quote: string;
};
export type Session = {
  previousId?: string | null;
  id: string;
  role: string;
  created: string;
  finished: string | null;
  mode: string;
  score: number | null;
  items: {
    prompt: {
      skill: string;
      question: string;
      category: string;
      difficulty: string;
    };
    answer: string;
    review: Review | null;
  }[];
};
export type Home = { resume: boolean; ai: boolean; sessions: Session[] };
export type Resume = { source: string; fields: Record<string, string> };
let registration: Promise<void> | undefined;

export function connectGuest() {
  if (sessionStorage.demo !== "connecting") return Promise.resolve();
  if (registration) return registration;
  const attempt = api<{ token: string }>("register", "POST", {
    name: "Guest",
    email: crypto.randomUUID() + "@demo.invalid",
    password: "a1" + crypto.randomUUID(),
  }).then(({ token }) => {
    if (registration !== attempt || sessionStorage.demo !== "connecting")
      throw new Error("Guest session closed.");
    sessionStorage.token = token;
    sessionStorage.demo = "yes";
  }).finally(() => {
    if (registration === attempt) registration = undefined;
  });
  registration = attempt;
  return attempt;
}

export function closeGuest() {
  registration = undefined;
  sessionStorage.removeItem("demo");
}

export function api<T = void>(
  path: string,
  method = "GET",
  body?: unknown,
  progress?: (n: number) => void,
): Promise<T> {
  if (path === "sessions/quick" || path.startsWith("sessions/quick/")) {
    return import("./quick").then(({ quickRound }) => quickRound(path, method, body) as T);
  }
  if (sessionStorage.demo === "connecting" && !["register", "login"].includes(path)) {
    if (!registration) return Promise.reject(new Error("Reconnect to start your interview."));
    return registration.then(() => api<T>(path, method, body, progress));
  }
  return new Promise((resolve, reject) => {
    const req = new XMLHttpRequest();
    req.open(method, "/api/" + path);
    req.timeout = 120000;
    if (sessionStorage.token)
      req.setRequestHeader("Authorization", "Bearer " + sessionStorage.token);
    if (progress)
      req.upload.onprogress = (e) => {
        if (e.lengthComputable)
          progress(Math.round((e.loaded / e.total) * 100));
      };
    req.onload = () => {
      if (req.status === 401 && sessionStorage.token) {
        sessionStorage.clear();
        location.assign("/login");
        return;
      }
      let value;
      try {
        value = JSON.parse(req.responseText);
      } catch {
        if (req.responseText.trim()) {
          reject(new Error("InterviewIQ could not reach the API. Wait a minute and try again."));
          return;
        }
      }
      if (req.status >= 500 || req.status === 405) {
        reject(new Error("The interview service is unavailable. Please retry in a minute."));
        return;
      }
      if (req.status >= 400)
        reject(
          new Error(value?.message || "Check your details and try again."),
        );
      else resolve(value);
    };
    req.onerror = req.ontimeout = () =>
      reject(
        new Error(
          "Connection interrupted. Check your history before retrying.",
        ),
      );
    if (body instanceof FormData) req.send(body);
    else {
      req.setRequestHeader("Content-Type", "application/json");
      req.send(JSON.stringify(body));
    }
  });
}
export const average = (a: (number | null)[]) => {
  let v = a.filter((x): x is number => x != null);
  return v.length ? Math.round(v.reduce((s, x) => s + x, 0) / v.length) : null;
};
export const dims = [
  "technical",
  "communication",
  "relevance",
  "clarity",
] as const;
export const label = (key: string) => key[0].toUpperCase() + key.slice(1);
export function metrics(s: Session) {
  return Object.fromEntries(
    dims.map((k) => [k, average(s.items.map((i) => i.review?.[k] ?? null))]),
  );
}

