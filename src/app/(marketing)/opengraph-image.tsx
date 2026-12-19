import { ImageResponse } from "next/og";

export const alt = "OrbitDesk — Make good work move";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#f8faf6", color: "#17231f", fontFamily: "Arial" }}><div style={{ display: "flex", alignItems: "center", gap: 15, color: "#167a55", fontSize: 26, fontWeight: 700 }}><div style={{ width: 42, height: 42, borderRadius: 13, background: "#167a55" }} /> orbitdesk</div><div style={{ display: "flex", flexDirection: "column", marginTop: 42, fontSize: 78, lineHeight: 1.02, letterSpacing: -5, fontWeight: 700 }}><span>Make good work</span><span style={{ color: "#167a55" }}>move.</span></div><div style={{ marginTop: 24, fontSize: 24, color: "#75817c" }}>A calmer workspace for teams in motion.</div></div>, size);
}
