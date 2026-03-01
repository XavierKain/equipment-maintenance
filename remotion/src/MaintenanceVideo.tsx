import React from "react";
import {
  AbsoluteFill,
  Composition,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  Easing,
} from "remotion";

// --- Color palette ---
const COLORS = {
  bg: "#0f1d2f",
  blue: "#2563eb",
  white: "#ffffff",
  red: "#ef4444",
  orange: "#f97316",
  green: "#22c55e",
  gray: "#94a3b8",
  lightBg: "#f8fafc",
};

// --- Scene 1: The Problem (0-7s) ---
const ProblemScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const titleOpacity = interpolate(frame, [0, 15], [0, 1], { extrapolateRight: "clamp" });
  const titleY = interpolate(frame, [0, 15], [30, 0], { extrapolateRight: "clamp" });

  const items = [
    { text: "Fryer oil not changed in 3 weeks", delay: 30 },
    { text: "HVAC filter — last replaced ???", delay: 50 },
    { text: "Failed health inspection", delay: 70 },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, padding: 60, justifyContent: "center" }}>
      <div
        style={{
          fontSize: 52,
          fontWeight: 800,
          color: COLORS.white,
          textAlign: "center",
          opacity: titleOpacity,
          transform: `translateY(${titleY}px)`,
          marginBottom: 50,
        }}
      >
        Equipment breaks when you{"\n"}
        <span style={{ color: COLORS.red }}>forget to maintain it.</span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16, alignItems: "center" }}>
        {items.map((item, i) => {
          const opacity = interpolate(frame, [item.delay, item.delay + 12], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });
          const x = interpolate(frame, [item.delay, item.delay + 12], [-40, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={i}
              style={{
                fontSize: 28,
                color: COLORS.red,
                opacity,
                transform: `translateX(${x}px)`,
                background: "rgba(239,68,68,0.1)",
                padding: "12px 24px",
                borderRadius: 12,
                borderLeft: `4px solid ${COLORS.red}`,
              }}
            >
              ⚠️ {item.text}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// --- Scene 2: The Dashboard (7-17s) ---
const DashboardScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({ frame, fps, config: { damping: 12 } });
  const cardOpacity = interpolate(frame, [20, 35], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const tasks = [
    { name: "Change fryer oil", equipment: "Deep Fryer #1", status: "overdue", badge: "3d overdue", color: COLORS.red },
    { name: "Replace HVAC filter", equipment: "Rooftop Unit", status: "due", badge: "Due tomorrow", color: COLORS.orange },
    { name: "Clean ice machine", equipment: "Ice Maker", status: "ok", badge: "in 12d", color: COLORS.green },
    { name: "Inspect walk-in freezer", equipment: "Walk-in Freezer", status: "ok", badge: "in 28d", color: COLORS.green },
  ];

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.lightBg, padding: 40, justifyContent: "center" }}>
      <div style={{ transform: `scale(${scale})`, textAlign: "center", marginBottom: 30 }}>
        <div style={{ fontSize: 20, fontWeight: 700, color: COLORS.gray, textTransform: "uppercase", letterSpacing: 2 }}>
          MaintainIt Dashboard
        </div>
      </div>

      {/* Stats row */}
      <div style={{ display: "flex", gap: 16, justifyContent: "center", marginBottom: 30, opacity: cardOpacity }}>
        {[
          { n: "1", label: "Overdue", color: COLORS.red },
          { n: "1", label: "Due Soon", color: COLORS.orange },
          { n: "2", label: "Up to Date", color: COLORS.green },
        ].map((s, i) => (
          <div
            key={i}
            style={{
              background: COLORS.white,
              borderRadius: 16,
              padding: "16px 32px",
              textAlign: "center",
              boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
            }}
          >
            <div style={{ fontSize: 36, fontWeight: 800, color: s.color }}>{s.n}</div>
            <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.gray }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Task list */}
      <div style={{ display: "flex", flexDirection: "column", gap: 10, maxWidth: 600, margin: "0 auto" }}>
        {tasks.map((task, i) => {
          const delay = 40 + i * 10;
          const opacity = interpolate(frame, [delay, delay + 10], [0, 1], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                background: COLORS.white,
                borderRadius: 12,
                padding: "14px 20px",
                boxShadow: "0 1px 4px rgba(0,0,0,0.05)",
                opacity,
              }}
            >
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 18, fontWeight: 600, color: "#1e293b" }}>{task.name}</div>
                <div style={{ fontSize: 14, color: COLORS.gray }}>{task.equipment}</div>
              </div>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: task.color,
                  background: `${task.color}15`,
                  padding: "4px 12px",
                  borderRadius: 999,
                }}
              >
                {task.badge}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// --- Scene 3: Notification (17-22s) ---
const NotificationScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const slideIn = spring({ frame, fps, config: { damping: 10 } });
  const bellShake = Math.sin(frame * 0.5) * 5;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bg, justifyContent: "center", alignItems: "center" }}>
      <div style={{ transform: `translateY(${interpolate(slideIn, [0, 1], [-100, 0])}px)`, textAlign: "center" }}>
        <div style={{ fontSize: 80, transform: `rotate(${bellShake}deg)`, marginBottom: 20 }}>🔔</div>
        <div
          style={{
            background: COLORS.white,
            borderRadius: 20,
            padding: "24px 40px",
            boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
            maxWidth: 500,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 600, color: COLORS.gray, marginBottom: 6 }}>MaintainIt</div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#1e293b", marginBottom: 8 }}>
            🔔 Maintenance Due Tomorrow
          </div>
          <div style={{ fontSize: 16, color: "#64748b" }}>
            "Replace HVAC filter" on Rooftop Unit is due tomorrow.
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// --- Scene 4: CTA (22-30s) ---
const CTAScene: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({ frame, fps, config: { damping: 12 } });
  const priceOpacity = interpolate(frame, [30, 45], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(135deg, ${COLORS.bg} 0%, #1e3a5f 50%, ${COLORS.blue} 100%)`,
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <div style={{ textAlign: "center", transform: `scale(${scale})` }}>
        <div style={{ fontSize: 56, fontWeight: 800, color: COLORS.white, marginBottom: 16, lineHeight: 1.2 }}>
          Never miss a<br />maintenance again.
        </div>
        <div style={{ opacity: priceOpacity }}>
          <div style={{ fontSize: 72, fontWeight: 900, color: COLORS.white, marginBottom: 8 }}>$25</div>
          <div style={{ fontSize: 24, color: "#93c5fd", marginBottom: 30 }}>One time. Forever.</div>
          <div
            style={{
              display: "inline-block",
              background: COLORS.white,
              color: COLORS.blue,
              fontSize: 22,
              fontWeight: 700,
              padding: "14px 40px",
              borderRadius: 12,
            }}
          >
            Buy on Gumroad
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// --- Root composition ---
export const MaintenanceVideo: React.FC = () => {
  return (
    <>
      <Composition
        id="MaintenanceVideo"
        component={MainComp}
        durationInFrames={900}
        fps={30}
        width={1080}
        height={1080}
      />
    </>
  );
};

const MainComp: React.FC = () => {
  return (
    <AbsoluteFill>
      <Sequence from={0} durationInFrames={210}>
        <ProblemScene />
      </Sequence>
      <Sequence from={210} durationInFrames={300}>
        <DashboardScene />
      </Sequence>
      <Sequence from={510} durationInFrames={150}>
        <NotificationScene />
      </Sequence>
      <Sequence from={660} durationInFrames={240}>
        <CTAScene />
      </Sequence>
    </AbsoluteFill>
  );
};
