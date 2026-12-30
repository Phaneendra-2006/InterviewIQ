import type { Session, Review } from "./api";

let round: Session;

function feedback(text: string): Review {
  const action = /\bI (?:built|made|led|implemented|fixed|designed|created|tested|used|added|changed|wrote|developed|improved|reduced|chose|worked)\b/i.test(text);
  const impact = /\b(result|improved|reduced|increased|saved|faster|solved|achieved|decreased)\b|\d+%/i.test(text);
  const context = /\b(project|team|problem|goal|needed|challenge|users?|task|app|system)\b/i.test(text);
  const detail = text.trim().split(/\s+/).length >= 25;
  const gap = !context ? "Describe the problem you faced." :
    !action ? "Explain one action you personally took." :
    !impact ? "Describe what changed for users." :
    !detail ? "Add a detail about how you made your decision." :
    "Explain a trade-off you considered.";
  return {
    technical: null,
    clarity: 25 + 40 * Number(context) + 35 * Number(detail),
    communication: 20 + 40 * Number(action) + 40 * Number(detail),
    relevance: 10 + 30 * (Number(context) + Number(action) + Number(impact)),
    explanation: "This estimate checks for project context, personal actions, outcome words and answer length.",
    strength: action ? "You named a personal contribution." : context ? "You gave project context." : "You made a start.",
    weakness: gap,
    missing: impact ? "Check that your outcome is supported by evidence." : "A concrete result.",
    next: "Try a 45-second answer. " + gap,
    improved: "Our goal was ___. I chose ___ because ___. I measured ___ and saw ___.",
    quote: text.slice(0, 100),
  };
}

export function quickRound(path: string, method: string, body: unknown) {
  if (method === "GET") {
    round = {
      id: "quick", created: new Date().toISOString(), finished: null,
      role: "Project walkthrough", mode: "Quick demo", score: null,
      items: [{
        prompt: {
          question: "Tell me about a project you built. What problem did it solve, and what was your contribution?",
          skill: "Project ownership", category: "Behavioral", difficulty: "Medium",
        },
        answer: "", review: null,
      }],
    };
    return round;
  }
  const answer = (body as { answer?: string })?.answer ?? "";
  if (path.endsWith("/follow-up")) {
    return {
      source: "Local",
      question: /\d|improved|reduced/i.test(answer)
        ? "How did you verify that result?"
        : "What changed for the people who used your project?",
    };
  }
  const item = round.items[0];
  if (method === "PUT") {
    round = { ...round, items: [{ ...item, answer }] };
  } else if (path.endsWith("/finish")) {
    const text = item.answer.replace(/\n\nFollow-up: .*?\nReply: /g, " ").trim();
    const review = text ? feedback(text) : null;
    round = {
      ...round, finished: new Date().toISOString(), items: [{ ...item, review }],
      score: review ? Math.round((review.communication + review.clarity + review.relevance) / 3) : null,
    };
  }
  return round;
}
