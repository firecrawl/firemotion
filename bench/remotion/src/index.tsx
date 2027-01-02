import { CameraMotionBlur } from "@remotion/motion-blur";
import type { CSSProperties } from "react";
import {
  AbsoluteFill, Composition, continueRender, delayRender, Easing, interpolate, registerRoot, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";

const wait = delayRender("fonts");
Promise.all(
  [["Medium", "500"], ["Bold", "700"], ["ExtraBold", "800"]].map(async ([file, weight]) => {
    document.fonts.add(await new FontFace("Inter Display", `url(${staticFile(`InterDisplay-${file}.ttf`)})`, { weight }).load());
  }),
).then(() => continueRender(wait));

const BARS: [string, number][] = [["Mercury", 4.9], ["Mars", 6.8], ["Venus", 12.1], ["Earth", 12.8], ["Neptune", 49.5], ["Uranus", 51.1], ["Saturn", 120.5], ["Jupiter", 143]];
const GO = 1.05, FLOOR = 942, TALL = 582, SLOT = 210, WIDE = 139;
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const rise = (t: number, at: number, long: number) => interpolate(t, [at, at + long], [0, 1], { ...clamp, easing: Easing.out(Easing.poly(5)) });

type Props = { title: string; blur: boolean };
const Film = ({ title, blur }: Props) =>
  blur ? <CameraMotionBlur shutterAngle={180} samples={10}><Chart title={title} /></CameraMotionBlur> : <Chart title={title} />;

function Chart({ title }: { title: string }) {
  const t = useCurrentFrame() / useVideoConfig().fps;
  const words = title.split(" ");
  const burst = interpolate(t, [GO + 0.8, GO + 1.5], [0, 1], clamp);
  return (
    <AbsoluteFill style={{ background: "#fbfbfc", fontFamily: "Inter Display", color: "#12151c" }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse 62% 70% at ${48 + 3 * Math.sin(t * 0.7)}% ${46 + 2 * Math.cos(t * 0.6)}%, #ffffff 0%, #f6f6f7 48%, #dfe0e2 118%)` }} />
      <AbsoluteFill style={{ opacity: 0.5, backgroundImage: "linear-gradient(#dfe3ee 1.5px, transparent 1.5px), linear-gradient(90deg, #dfe3ee 1.5px, transparent 1.5px)", backgroundSize: "104px 104px", backgroundPosition: `${t * 6}px ${t * 3}px` }} />
      <div style={{ position: "absolute", left: 116, top: 80, fontSize: 98, fontWeight: 800, letterSpacing: -2, whiteSpace: "pre" }}>
        {words.map((word, i) => {
          const g = rise(t, i * 0.06, 0.6);
          return <span key={i} style={{ display: "inline-block", opacity: g, transform: `translateY(${(1 - g) * 40}px)` }}>{word}{i < words.length - 1 ? " " : ""}</span>;
        })}
      </div>
      <div style={{ position: "absolute", left: 120, top: 200, fontSize: 30, fontWeight: 500, color: "#5b5f66", opacity: rise(t, 0.25, 0.6) }}>Diameter, thousand km</div>
      <div style={{ position: "absolute", left: 120, top: FLOOR, height: 3, width: 1680 * rise(t, 0.25, 0.6), background: "#bfc0c2" }} />
      {BARS.map(([name, value], i) => {
        const win = i === BARS.length - 1;
        const g = rise(t, win ? GO : GO - 0.15 - 0.05 * (BARS.length - i), 1.3);
        const high = Math.max(4, (TALL * value * g) / 143);
        const label: CSSProperties = { position: "absolute", left: 120 + SLOT * i, width: SLOT, textAlign: "center", fontSize: 36, opacity: Math.min(1, g * 4), color: win ? "#12151c" : "#5b5f66" };
        return (
          <div key={name} style={{ fontVariantNumeric: "tabular-nums" }}>
            <div style={{ position: "absolute", left: 120 + SLOT * i + (SLOT - WIDE) / 2, top: FLOOR - high, width: WIDE, height: high, opacity: g > 0 ? 1 : 0, borderRadius: 12, background: win ? "linear-gradient(#1a43c0, #1f4fe0)" : "#bfc0c2", boxShadow: "0 10px 24px rgb(0 0 0 / 0.06)" }} />
            <div style={{ ...label, top: FLOOR - high - 54, fontWeight: 700 }}>{(value * g).toFixed(1)}</div>
            <div style={{ ...label, top: FLOOR + 20, fontWeight: 500 }}>{name}</div>
          </div>
        );
      })}
      {burst > 0 && burst < 1 && Array.from({ length: 18 }, (_, i) => {
        const turn = i * 20 + (i % 3) * 7, far = 90 + (1 - (1 - burst) ** 3) * (90 + (i % 4) * 34);
        return <div key={i} style={{ position: "absolute", left: 1695, top: 360, width: 26 * (1 - burst), height: 5, borderRadius: 3, background: "#1a43c0", opacity: 1 - burst, transform: `rotate(${turn}deg) translateX(${far}px)`, transformOrigin: "0 50%" }} />;
      })}
    </AbsoluteFill>
  );
}

registerRoot(() => <Composition id="bars" component={Film} defaultProps={{ title: "How big are the planets?", blur: false }} durationInFrames={180} fps={30} width={1920} height={1080} />);
