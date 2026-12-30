import { metrics, Session } from "./api";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";

export default function Chart({ data }: { data: Session[] }) {
  const rows = data
    .slice()
    .reverse()
    .map((s, i) => ({ round: i + 1, score: s.score, ...metrics(s) }));
  return (
    <section className="card">
      <h3>Performance over time</h3>
      <div className="row legend">
        <span>● Overall</span>
        <span>● Communication</span>
        <span>● Technical</span>
      </div>
      {rows.length ? (
        <ResponsiveContainer width="100%" height={230}>
          <LineChart data={rows} margin={{ right: 22, top: 12 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="round" />
            <YAxis width={32} domain={[0, 100]} />
            <Tooltip contentStyle={{ background: "var(--card)" }} />
            {["score", "communication", "technical"].map((k, i) => (
              <Line
                key={k}
                dataKey={k}
                stroke={["#7950ef", "#0cb899", "#fb9753"][i]}
                strokeWidth={3}
                type="monotone"
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      ) : (
        <p className="empty">Complete an interview to start your chart.</p>
      )}
      <small>Scored rounds in chronological order · out of 100</small>
    </section>
  );
}
