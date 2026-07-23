import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<div style={{ width: 64, height: 64, display: "flex", alignItems: "center", justifyContent: "center", background: "#0b2535", color: "#7ff2c3", fontSize: 32, fontWeight: 900, borderRadius: 14 }}>宣</div>, size);
}
