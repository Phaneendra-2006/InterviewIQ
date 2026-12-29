import React from "react";
export function Wave() {
  return (
    <div className="wave" aria-hidden>
      {Array.from({ length: 49 }, (_, i) => (
        <b
          key={i}
          style={{
            height:
              5 +
              Math.abs(Math.sin(i * 1.64) * Math.cos(i * 0.21)) *
                62 *
                Math.sin((Math.PI * i) / 49) +
              "px",
          }}
        />
      ))}
    </div>
  );
}
export function ErrorLine({ error }: { error: string }) {
  return error ? (
    <p role="alert" className="error">
      {error}
    </p>
  ) : null;
}
