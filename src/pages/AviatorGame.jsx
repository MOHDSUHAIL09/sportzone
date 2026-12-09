import React from "react";

export default function AviatorGame() {
  return (
    <div
      style={{
        width: "100%",
        height: "calc(100dvh - 220px)",
        minHeight: "300px",
        background: "#101010",
        overflowY: "auto",
        overflowX: "hidden",
        WebkitOverflowScrolling: "touch",
        boxSizing: "border-box",
      }}
    >
      <iframe
        src="https://client.demo.eu.crash.aviator.studio:81/demo?language=en"
        title="Aviator Demo"
        allowFullScreen
        style={{
          width: "100%",
          height: "100%",
          border: "none",
          display: "block",
        }}
      />
    </div>
  );
}