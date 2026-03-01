import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Sequence,
} from "remotion";

// ── Scene 1: Broken Equipment / Missed Maintenance Alert (0-8s, frames 0-239) ──

const Scene1: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const warningOpacity = interpolate(frame, [0, 15], [0, 1], {
    extrapolateRight: "clamp",
  });

  const shakeX =
    frame > 30
      ? Math.sin(frame * 0.8) * interpolate(frame, [30, 90], [0, 8], { extrapolateRight: "clamp" })
      : 0;

  const alertScale = spring({ frame: frame - 40, fps, config: { damping: 8, stiffness: 80 } });

  const pulseOpacity =
    frame > 60 ? 0.3 + 0.7 * Math.abs(Math.sin(frame * 0.12)) : 0;

  const crackProgress = interpolate(frame, [80, 140], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const costSlide = spring({ frame: frame - 150, fps, config: { damping: 12 } });

  return (
    <AbsoluteFill style={{ backgroundColor: "#1a0a0a" }}>
      {/* Pulsing red background overlay */}
      <AbsoluteFill
        style={{
          backgroundColor: `rgba(200, 0, 0, ${pulseOpacity * 0.15})`,
        }}
      />

      {/* Equipment silhouette (rectangle representing a fryer) */}
      <div
        style={{
          position: "absolute",
          top: 350,
          left: 200,
          width: 500,
          height: 400,
          backgroundColor: "#2a2a2a",
          borderRadius: 20,
          transform: `translateX(${shakeX}px)`,
          opacity: warningOpacity,
          border: "3px solid #444",
        }}
      >
        {/* Equipment label */}
        <div
          style={{
            color: "#666",
            fontSize: 28,
            textAlign: "center",
            marginTop: 30,
            fontFamily: "monospace",
          }}
        >
          COMMERCIAL FRYER
        </div>
        {/* Equipment body detail */}
        <div
          style={{
            margin: "30px auto",
            width: 400,
            height: 200,
            backgroundColor: "#222",
            borderRadius: 10,
            border: "2px solid #333",
          }}
        />
        {/* Crack lines */}
        <div
          style={{
            position: "absolute",
            top: 120,
            left: 150,
            width: 200 * crackProgress,
            height: 4,
            backgroundColor: "#ff3333",
            transform: "rotate(25deg)",
            boxShadow: "0 0 10px rgba(255,0,0,0.8)",
          }}
        />
        <div
          style={{
            position: "absolute",
            top: 180,
            left: 200,
            width: 150 * crackProgress,
            height: 3,
            backgroundColor: "#ff3333",
            transform: "rotate(-15deg)",
            boxShadow: "0 0 10px rgba(255,0,0,0.8)",
          }}
        />
      </div>

      {/* Warning triangle */}
      <div
        style={{
          position: "absolute",
          top: 800,
          left: "50%",
          transform: `translateX(-50%) scale(${alertScale})`,
          width: 0,
          height: 0,
          borderLeft: "80px solid transparent",
          borderRight: "80px solid transparent",
          borderBottom: "140px solid #ff2222",
          filter: "drop-shadow(0 0 30px rgba(255,0,0,0.6))",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 50,
            left: -18,
            fontSize: 64,
            fontWeight: 900,
            color: "#fff",
            fontFamily: "Arial, sans-serif",
          }}
        >
          !
        </div>
      </div>

      {/* Alert text */}
      <div
        style={{
          position: "absolute",
          top: 1000,
          width: "100%",
          textAlign: "center",
          opacity: alertScale,
        }}
      >
        <div
          style={{
            fontSize: 52,
            fontWeight: 900,
            color: "#ff3333",
            fontFamily: "Arial, sans-serif",
            textShadow: "0 0 20px rgba(255,0,0,0.5)",
            letterSpacing: 2,
          }}
        >
          MAINTENANCE OVERDUE
        </div>
        <div
          style={{
            fontSize: 30,
            color: "#ff6666",
            fontFamily: "Arial, sans-serif",
            marginTop: 15,
          }}
        >
          Equipment failure is expensive
        </div>
      </div>

      {/* Cost counter */}
      <div
        style={{
          position: "absolute",
          top: 1200,
          width: "100%",
          textAlign: "center",
          transform: `translateY(${(1 - costSlide) * 60}px)`,
          opacity: costSlide,
        }}
      >
        <div
          style={{
            fontSize: 72,
            fontWeight: 900,
            color: "#ff4444",
            fontFamily: "monospace",
          }}
        >
          $
          {Math.floor(
            interpolate(frame, [150, 230], [0, 4800], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })
          ).toLocaleString()}
        </div>
        <div style={{ fontSize: 24, color: "#aa4444", fontFamily: "Arial, sans-serif" }}>
          avg. emergency repair cost
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Scene 2: App Dashboard with Equipment List (8-18s, frames 240-539) ──

const equipmentItems = [
  { name: "Walk-in Cooler", status: "green", lastService: "2 days ago", next: "28 days" },
  { name: "Commercial Fryer #1", status: "orange", lastService: "45 days ago", next: "3 days" },
  { name: "Dishwasher", status: "green", lastService: "10 days ago", next: "20 days" },
  { name: "Ice Machine", status: "red", lastService: "92 days ago", next: "OVERDUE" },
  { name: "Exhaust Hood", status: "green", lastService: "5 days ago", next: "55 days" },
  { name: "Oven #2", status: "orange", lastService: "52 days ago", next: "8 days" },
];

const statusColors: Record<string, string> = {
  green: "#22c55e",
  orange: "#f59e0b",
  red: "#ef4444",
};

const Scene2: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const headerSlide = spring({ frame, fps, config: { damping: 14 } });

  return (
    <AbsoluteFill style={{ backgroundColor: "#0f172a" }}>
      {/* Status bar */}
      <div
        style={{
          height: 50,
          backgroundColor: "#1e293b",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ color: "#94a3b8", fontSize: 18, fontFamily: "monospace" }}>9:41 AM</div>
      </div>

      {/* App header */}
      <div
        style={{
          padding: "30px 40px",
          transform: `translateY(${(1 - headerSlide) * -50}px)`,
          opacity: headerSlide,
        }}
      >
        <div style={{ fontSize: 20, color: "#64748b", fontFamily: "Arial, sans-serif" }}>
          Dashboard
        </div>
        <div
          style={{
            fontSize: 42,
            fontWeight: 800,
            color: "#f8fafc",
            fontFamily: "Arial, sans-serif",
            marginTop: 5,
          }}
        >
          My Equipment
        </div>

        {/* Summary badges */}
        <div style={{ display: "flex", gap: 15, marginTop: 20 }}>
          {[
            { label: "Healthy", count: 3, color: "#22c55e" },
            { label: "Due Soon", count: 2, color: "#f59e0b" },
            { label: "Overdue", count: 1, color: "#ef4444" },
          ].map((badge, i) => {
            const badgeSpring = spring({ frame: frame - 10 - i * 5, fps, config: { damping: 12 } });
            return (
              <div
                key={badge.label}
                style={{
                  backgroundColor: `${badge.color}22`,
                  border: `2px solid ${badge.color}`,
                  borderRadius: 12,
                  padding: "8px 20px",
                  transform: `scale(${badgeSpring})`,
                }}
              >
                <span
                  style={{
                    color: badge.color,
                    fontSize: 22,
                    fontWeight: 700,
                    fontFamily: "Arial, sans-serif",
                  }}
                >
                  {badge.count}
                </span>
                <span
                  style={{
                    color: badge.color,
                    fontSize: 16,
                    marginLeft: 8,
                    fontFamily: "Arial, sans-serif",
                  }}
                >
                  {badge.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Equipment cards */}
      <div style={{ padding: "10px 40px" }}>
        {equipmentItems.map((item, i) => {
          const cardSpring = spring({
            frame: frame - 20 - i * 8,
            fps,
            config: { damping: 12, stiffness: 100 },
          });
          const slideX = interpolate(cardSpring, [0, 1], [400, 0]);

          return (
            <div
              key={item.name}
              style={{
                backgroundColor: "#1e293b",
                borderRadius: 16,
                padding: "22px 28px",
                marginBottom: 14,
                transform: `translateX(${slideX}px)`,
                opacity: cardSpring,
                display: "flex",
                alignItems: "center",
                borderLeft: `5px solid ${statusColors[item.status]}`,
              }}
            >
              {/* Status dot */}
              <div
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: "50%",
                  backgroundColor: statusColors[item.status],
                  marginRight: 20,
                  boxShadow: `0 0 12px ${statusColors[item.status]}88`,
                }}
              />
              <div style={{ flex: 1 }}>
                <div
                  style={{
                    fontSize: 26,
                    fontWeight: 700,
                    color: "#f1f5f9",
                    fontFamily: "Arial, sans-serif",
                  }}
                >
                  {item.name}
                </div>
                <div
                  style={{
                    fontSize: 18,
                    color: "#64748b",
                    fontFamily: "Arial, sans-serif",
                    marginTop: 4,
                  }}
                >
                  Serviced {item.lastService}
                </div>
              </div>
              <div
                style={{
                  fontSize: 18,
                  color: statusColors[item.status],
                  fontWeight: 600,
                  fontFamily: "Arial, sans-serif",
                }}
              >
                {item.next === "OVERDUE" ? "OVERDUE" : `Next: ${item.next}`}
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// ── Scene 3: Push Notification on Phone Mockup (18-27s, frames 540-809) ──

const Scene3: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phoneScale = spring({ frame, fps, config: { damping: 14, stiffness: 60 } });
  const notifSlide = spring({ frame: frame - 40, fps, config: { damping: 10, stiffness: 80 } });
  const bellShake =
    frame > 50 && frame < 100 ? Math.sin(frame * 1.2) * 15 : 0;
  const glowPulse =
    frame > 50 ? 0.4 + 0.6 * Math.abs(Math.sin((frame - 50) * 0.08)) : 0;

  const secondNotif = spring({ frame: frame - 120, fps, config: { damping: 12 } });
  const checkmark = spring({ frame: frame - 180, fps, config: { damping: 10 } });

  return (
    <AbsoluteFill style={{ backgroundColor: "#0c0c1a" }}>
      {/* Background glow */}
      <div
        style={{
          position: "absolute",
          top: 300,
          left: 150,
          width: 600,
          height: 600,
          borderRadius: "50%",
          background: `radial-gradient(circle, rgba(59,130,246,${glowPulse * 0.15}) 0%, transparent 70%)`,
        }}
      />

      {/* Phone frame */}
      <div
        style={{
          position: "absolute",
          top: 200,
          left: 150,
          width: 600,
          height: 1100,
          backgroundColor: "#1a1a2e",
          borderRadius: 50,
          border: "4px solid #333",
          transform: `scale(${phoneScale})`,
          overflow: "hidden",
          boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
        }}
      >
        {/* Phone notch */}
        <div
          style={{
            width: 200,
            height: 35,
            backgroundColor: "#0c0c1a",
            borderRadius: "0 0 20px 20px",
            margin: "0 auto",
          }}
        />

        {/* Time display */}
        <div
          style={{
            textAlign: "center",
            marginTop: 80,
            fontSize: 80,
            fontWeight: 200,
            color: "#e2e8f0",
            fontFamily: "Arial, sans-serif",
            letterSpacing: 4,
          }}
        >
          9:41
        </div>
        <div
          style={{
            textAlign: "center",
            fontSize: 24,
            color: "#64748b",
            fontFamily: "Arial, sans-serif",
            marginTop: 8,
          }}
        >
          Tuesday, March 3
        </div>

        {/* Notification card 1 */}
        <div
          style={{
            margin: "80px 30px 0",
            backgroundColor: "rgba(30,41,59,0.95)",
            borderRadius: 20,
            padding: "20px 24px",
            transform: `translateY(${(1 - notifSlide) * -200}px)`,
            opacity: notifSlide,
            backdropFilter: "blur(10px)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            {/* App icon */}
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: "#3b82f6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  fontSize: 22,
                  color: "#fff",
                  fontWeight: 900,
                  fontFamily: "Arial, sans-serif",
                  transform: `rotate(${bellShake}deg)`,
                }}
              >
                EM
              </div>
            </div>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#e2e8f0",
                  fontFamily: "Arial, sans-serif",
                }}
              >
                Equipment Maintenance
              </div>
              <div style={{ fontSize: 14, color: "#64748b", fontFamily: "Arial, sans-serif" }}>
                now
              </div>
            </div>
          </div>
          <div
            style={{
              fontSize: 22,
              color: "#f59e0b",
              fontWeight: 600,
              marginTop: 12,
              fontFamily: "Arial, sans-serif",
            }}
          >
            Fryer maintenance due in 3 days
          </div>
          <div style={{ fontSize: 18, color: "#94a3b8", marginTop: 6, fontFamily: "Arial, sans-serif" }}>
            Schedule service now to avoid downtime
          </div>
        </div>

        {/* Notification card 2 */}
        <div
          style={{
            margin: "16px 30px 0",
            backgroundColor: "rgba(30,41,59,0.95)",
            borderRadius: 20,
            padding: "20px 24px",
            transform: `translateY(${(1 - secondNotif) * -200}px)`,
            opacity: secondNotif,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: 10,
                backgroundColor: "#22c55e",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  fontSize: 26,
                  color: "#fff",
                  fontWeight: 900,
                  fontFamily: "Arial, sans-serif",
                }}
              >
                EM
              </div>
            </div>
            <div>
              <div
                style={{
                  fontSize: 18,
                  fontWeight: 700,
                  color: "#e2e8f0",
                  fontFamily: "Arial, sans-serif",
                }}
              >
                Equipment Maintenance
              </div>
              <div style={{ fontSize: 14, color: "#64748b", fontFamily: "Arial, sans-serif" }}>
                2m ago
              </div>
            </div>
          </div>
          <div
            style={{
              fontSize: 22,
              color: "#22c55e",
              fontWeight: 600,
              marginTop: 12,
              fontFamily: "Arial, sans-serif",
            }}
          >
            Walk-in Cooler service complete
          </div>
        </div>

        {/* Checkmark animation */}
        <div
          style={{
            position: "absolute",
            bottom: 150,
            left: "50%",
            transform: `translateX(-50%) scale(${checkmark})`,
            width: 80,
            height: 80,
            borderRadius: "50%",
            backgroundColor: "#22c55e",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 0 30px rgba(34,197,94,0.4)",
          }}
        >
          <div
            style={{
              fontSize: 44,
              color: "#fff",
              fontWeight: 900,
              fontFamily: "Arial, sans-serif",
              marginTop: -4,
            }}
          >
            ✓
          </div>
        </div>
      </div>

      {/* Caption text */}
      <div
        style={{
          position: "absolute",
          bottom: 100,
          width: "100%",
          textAlign: "center",
          opacity: notifSlide,
        }}
      >
        <div
          style={{
            fontSize: 32,
            color: "#94a3b8",
            fontFamily: "Arial, sans-serif",
            fontWeight: 600,
          }}
        >
          Never get caught off guard
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ── Scene 4: Logo + CTA (27-30s, frames 810-899) ──

const Scene4: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const logoScale = spring({ frame, fps, config: { damping: 10, stiffness: 80 } });
  const textOpacity = interpolate(frame, [15, 35], [0, 1], { extrapolateRight: "clamp" });
  const priceSpring = spring({ frame: frame - 30, fps, config: { damping: 8 } });
  const ctaPulse = frame > 50 ? 0.95 + 0.05 * Math.sin(frame * 0.15) : 1;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: "#0f172a",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Background gradient accent */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background:
            "radial-gradient(ellipse at 50% 30%, rgba(59,130,246,0.12) 0%, transparent 60%)",
        }}
      />

      {/* Logo mark */}
      <div
        style={{
          width: 160,
          height: 160,
          borderRadius: 36,
          backgroundColor: "#3b82f6",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${logoScale})`,
          boxShadow: "0 10px 40px rgba(59,130,246,0.3)",
        }}
      >
        <div
          style={{
            fontSize: 72,
            fontWeight: 900,
            color: "#ffffff",
            fontFamily: "Arial, sans-serif",
            letterSpacing: -2,
          }}
        >
          EM
        </div>
      </div>

      {/* App name */}
      <div
        style={{
          marginTop: 40,
          fontSize: 48,
          fontWeight: 800,
          color: "#f8fafc",
          fontFamily: "Arial, sans-serif",
          textAlign: "center",
          opacity: textOpacity,
          lineHeight: 1.2,
          padding: "0 60px",
        }}
      >
        Equipment Maintenance Tracker
      </div>

      {/* Tagline */}
      <div
        style={{
          marginTop: 20,
          fontSize: 28,
          color: "#94a3b8",
          fontFamily: "Arial, sans-serif",
          textAlign: "center",
          opacity: textOpacity,
        }}
      >
        Track. Maintain. Save money.
      </div>

      {/* Price badge */}
      <div
        style={{
          marginTop: 60,
          backgroundColor: "#22c55e",
          borderRadius: 20,
          padding: "18px 50px",
          transform: `scale(${priceSpring * ctaPulse})`,
          boxShadow: "0 8px 30px rgba(34,197,94,0.3)",
        }}
      >
        <div
          style={{
            fontSize: 44,
            fontWeight: 900,
            color: "#fff",
            fontFamily: "Arial, sans-serif",
          }}
        >
          $25 one-time
        </div>
      </div>

      {/* Subtitle */}
      <div
        style={{
          marginTop: 20,
          fontSize: 26,
          color: "#64748b",
          fontFamily: "Arial, sans-serif",
          opacity: priceSpring,
        }}
      >
        Never miss maintenance again
      </div>
    </AbsoluteFill>
  );
};

// ── Main Composition ──

export const MaintenanceVideo: React.FC = () => {
  return (
    <AbsoluteFill>
      {/* Scene 1: 0-8s (frames 0-239) */}
      <Sequence from={0} durationInFrames={240}>
        <Scene1 />
      </Sequence>

      {/* Scene 2: 8-18s (frames 240-539) */}
      <Sequence from={240} durationInFrames={300}>
        <Scene2 />
      </Sequence>

      {/* Scene 3: 18-27s (frames 540-809) */}
      <Sequence from={540} durationInFrames={270}>
        <Scene3 />
      </Sequence>

      {/* Scene 4: 27-30s (frames 810-899) */}
      <Sequence from={810} durationInFrames={90}>
        <Scene4 />
      </Sequence>
    </AbsoluteFill>
  );
};
