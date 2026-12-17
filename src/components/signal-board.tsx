"use client";
/* Patient dashboard in the style of "Signal Matrix Board" (21st.dev, @systra-tools).
   It shows only what is stored in the patient's account: no sample readings. */
import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, Plus, QrCode } from "lucide-react";
import { formatDate, type MedicalRecord, type Medication } from "@/lib/data";
import "@fontsource/hanken-grotesk/500.css";
import "@fontsource/hanken-grotesk/600.css";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/500.css";
import "@fontsource/figtree/600.css";
import "./signal-board.css";

const ease = [0.22, 1, 0.36, 1] as const;

const CARD = "rgba(255,255,255,.92)";
const INK = "#0c4a6e";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='90' height='90'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Crect width='90' height='90' filter='url(%23n)'/%3E%3C/svg%3E\")";

// Card colours, matched to the sky-blue wave background.
const mesh = (light: string, base: string) =>
  `radial-gradient(640px 500px at 100% 0%, ${light} 0%, transparent 70%), ${base}`;
const OCEAN = mesh("#0ea5e9", "#075985");
const TEAL = mesh("#14b8a6", "#115e59");
const NAVY = mesh("#2563eb", "#172554");
const DEEP = mesh("#0891b2", "#164e63");
const SLATE = mesh("#475569", "#1e293b");

const VIDEO_CELL = "https://cdn.21st.dev/assets/mirror/c1/c145eadf6bbfebfff25a470c09fd88a0e8500915d7d2d7bf47c1c21eabe2a64a.mp4";
const VIDEO_MIND = "https://cdn.21st.dev/assets/mirror/f3/f31521246c51aa8dfdc7a890dcf7000c0c0d3410b5b08d1a733815f82a407fde.mp4";

// A 5 x 7 grid per character. A one is a lit dot.
const GLYPHS: Record<string, string[]> = {
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  ".": ["00", "00", "00", "00", "00", "00", "01"],
};

type Size = "sm" | "md" | "lg" | "xl";

const DOT: Record<Size, { d: number; gap: number; space: number }> = {
  sm: { d: 4, gap: 1.8, space: 6 },
  md: { d: 5.5, gap: 2.2, space: 8 },
  lg: { d: 7, gap: 2.8, space: 10 },
  xl: { d: 9, gap: 3.4, space: 12 },
};

/** A number as a dot matrix. Every lit dot comes on separately. */
function DotNumber({
  value,
  size = "md",
  color = INK,
  shown,
  reduce,
  delay = 0,
}: {
  value: string;
  size?: Size;
  color?: string;
  shown: boolean;
  reduce: boolean;
  delay?: number;
}) {
  const { d, gap, space } = DOT[size];
  let lit = 0;

  return (
    <span style={{ display: "inline-flex", alignItems: "flex-end", gap: space }} role="img" aria-label={value}>
      {[...value].map((ch, gi) => {
        const rows = GLYPHS[ch];
        if (!rows) return null;
        const cols = rows[0].length;
        return (
          <span
            key={gi}
            aria-hidden
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${cols}, ${d}px)`,
              gridTemplateRows: `repeat(7, ${d}px)`,
              gap,
            }}
          >
            {rows.flatMap((row, ri) =>
              [...row].map((cell, ci) => {
                if (cell !== "1") {
                  return <span key={`${ri}-${ci}`} style={{ width: d, height: d }} />;
                }
                const step = lit++;
                return (
                  <motion.span
                    key={`${ri}-${ci}`}
                    style={{ borderRadius: 999, width: d, height: d, background: color }}
                    initial={reduce ? false : { opacity: 0, scale: 0.2 }}
                    animate={shown ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.2 }}
                    transition={{
                      duration: 0.3,
                      ease,
                      delay: reduce ? 0 : delay + step * 0.008,
                    }}
                  />
                );
              }),
            )}
          </span>
        );
      })}
    </span>
  );
}


const pad = (n: number) => String(n).padStart(2, "0");

function Card({ background, video, dark, className = "", delay = 0, reduce, children }: {
  background?: string; video?: string; dark?: boolean; className?: string; delay?: number; reduce: boolean; children: ReactNode;
}) {
  return (
    <motion.article
      className={`smb-card ${dark ? "smb-dark" : ""} ${className}`}
      style={{ background: background ?? CARD }}
      initial={reduce ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease, delay: reduce ? 0 : delay }}
    >
      {video && !reduce && <video className="smb-media" src={video} autoPlay muted loop playsInline preload="metadata" aria-hidden />}
      {video && <span className="smb-shade" aria-hidden />}
      {dark && <span className="smb-grain" style={{ backgroundImage: GRAIN }} aria-hidden />}
      <div className="smb-body">{children}</div>
    </motion.article>
  );
}

function Head({ kicker, title, href, label }: { kicker: string; title: string; href?: string; label?: string }) {
  return (
    <div className="smb-head">
      <div>
        <div className="smb-kicker">{kicker}</div>
        <h2 className="smb-title">{title}</h2>
      </div>
      {href && <Link href={href} className="smb-round" aria-label={label}><ArrowUpRight size={16} strokeWidth={1.5} /></Link>}
    </div>
  );
}

const VIEWS = ["Overview", "Medicines", "History"] as const;

export type SignalBoardProps = {
  name: string; patientId: string; bloodGroup: string;
  records: MedicalRecord[]; medicines: Medication[];
};

export function SignalBoard({ name, patientId, bloodGroup, records, medicines }: SignalBoardProps) {
  const reduce = useReducedMotion() ?? false;
  const [view, setView] = useState<(typeof VIEWS)[number]>("Overview");
  const active = medicines.filter((m) => m.status === "active");
  const stopped = medicines.filter((m) => m.status !== "active");
  const allergies = records.filter((r) => r.kind === "Allergy");
  const visits = records.filter((r) => r.kind === "Visit");
  const reports = records.filter((r) => r.kind === "Report");
  const latest = visits[0];

  // Records added per month, for the last six months.
  const now = new Date();
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const key = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    return { key, label: d.toLocaleDateString("en-IN", { month: "short" }), count: records.filter((r) => r.date.startsWith(key)).length };
  });
  const most = Math.max(1, ...months.map((m) => m.count));

  const totals = [
    { label: "Health records", value: records.length },
    { label: "Active medicines", value: active.length },
    { label: "Allergies", value: allergies.length },
    { label: "Care visits", value: visits.length },
  ];

  const medicineRows = (list: Medication[], empty: string) => list.length
    ? <ul className="smb-list">{list.map((m) => <li key={m.id}><strong>{m.name} {m.dose}</strong><span>{m.frequency}</span></li>)}</ul>
    : <p className="smb-note">{empty}</p>;

  return (
    <div className="smb">
      <div className="smb-tabs" role="group" aria-label="Dashboard views">
        {VIEWS.map((v) => <button key={v} type="button" aria-pressed={v === view} onClick={() => setView(v)}>{v}</button>)}
      </div>

      <div className="smb-grid" key={view}>
        {view === "Overview" && <>
          <section className="smb-strip smb-12">
            <div className="smb-cell">
              <div><div className="smb-kicker">Patient</div><div className="smb-name">{name}</div></div>
              <div className="smb-chips"><span>{bloodGroup ? `Blood group ${bloodGroup}` : "Blood group not added"}</span><span>ID {patientId}</span></div>
            </div>
            {totals.map((t, i) => (
              <div className="smb-cell" key={t.label}>
                <div className="smb-kicker">{t.label}</div>
                <DotNumber value={pad(t.value)} size="md" shown reduce={reduce} delay={0.2 + i * 0.06} />
              </div>
            ))}
          </section>

          <Card className="smb-5" background={OCEAN} dark delay={0.1} reduce={reduce}>
            <Head kicker="Latest visit" title={latest?.title ?? "No visits yet"} href="/patient/history" label="View medical history" />
            <p className="smb-note">{latest ? `${latest.hospital} · ${formatDate(latest.date)}` : "Your visits will appear here."}</p>
          </Card>

          <Card className="smb-4" background={TEAL} video={VIDEO_CELL} dark delay={0.16} reduce={reduce}>
            <Head kicker="Allergies" title={allergies.length ? "Tell your care team" : "None added"} />
            <div className="smb-figure"><DotNumber value={pad(allergies.length)} size="lg" color="#fff" shown reduce={reduce} delay={0.35} /></div>
            <p className="smb-note">{allergies.length ? allergies.map((a) => `${a.title} (${a.status === "confirmed" ? "clinician confirmed" : "patient reported"})`).join(", ") : "No allergies have been added to your records."}</p>
          </Card>

          <div className="smb-3 smb-stack">
            <Card delay={0.22} reduce={reduce}>
              <Head kicker="Reports" title="Upload a report" />
              <p className="smb-note">{reports.length} on file</p>
              <Link className="smb-pill" href="/patient/upload"><Plus size={14} /> Add</Link>
            </Card>
            <Card background={SLATE} dark delay={0.28} reduce={reduce}>
              <Head kicker="Sharing" title="Share with a doctor" />
              <p className="smb-note">Create a temporary pass.</p>
              <Link className="smb-pill" href="/patient/share"><QrCode size={14} /> Share</Link>
            </Card>
          </div>

          <Card className="smb-5" background={NAVY} video={VIDEO_MIND} dark delay={0.32} reduce={reduce}>
            <Head kicker="Medicines" title="Current list" href="/patient/medicines" label="View medicines" />
            {medicineRows(active.slice(0, 3), "No active medicines recorded.")}
          </Card>

          <Card className="smb-7" background={DEEP} dark delay={0.38} reduce={reduce}>
            <Head kicker="Last six months" title="Records by month" />
            <div className="smb-bars">
              {months.map((m, i) => (
                <div key={m.key}>
                  <b>{m.count}</b>
                  <motion.span style={{ height: m.count ? (m.count / most) * 110 : 4 }} initial={reduce ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ duration: 0.6, ease, delay: reduce ? 0 : 0.4 + i * 0.06 }} />
                  <small>{m.label}</small>
                </div>
              ))}
            </div>
          </Card>
        </>}

        {view === "Medicines" && <>
          <Card className="smb-7" background={NAVY} dark reduce={reduce}>
            <Head kicker="Taking now" title="Active medicines" href="/patient/medicines" label="Manage medicines" />
            {medicineRows(active, "No active medicines recorded.")}
          </Card>
          <Card className="smb-5" delay={0.1} reduce={reduce}>
            <Head kicker="Earlier" title="Stopped medicines" />
            {medicineRows(stopped, "No stopped medicines.")}
          </Card>
        </>}

        {view === "History" && (
          <Card className="smb-12" reduce={reduce}>
            <Head kicker="Timeline" title="Recent health activity" href="/patient/history" label="View full history" />
            {records.length
              ? <ul className="smb-list">{records.slice(0, 8).map((r) => <li key={r.id}><strong>{r.title}</strong><span>{formatDate(r.date)} · {r.hospital}</span></li>)}</ul>
              : <p className="smb-note">Your health history is empty. Add a record when you are ready.</p>}
          </Card>
        )}
      </div>
    </div>
  );
}
