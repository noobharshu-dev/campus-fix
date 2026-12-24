import { ImageResponse } from "next/og";

export const alt = "CampusFix — Public board for campus issues";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Generates a 1200x630 Open Graph preview showing a real board card layout
 * (mineral teal palette, per DESIGN.md — no stock graphics).
 */
export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          background: "linear-gradient(145deg, #e2eff2 0%, #f1f7f8 55%, #f4f8f9 100%)",
          padding: "64px 72px",
          fontFamily: "system-ui, sans-serif",
          color: "#0e1f24",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            maxWidth: "560px",
            gap: "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              color: "#0d5e6d",
              fontSize: "28px",
              fontWeight: 700,
            }}
          >
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                background: "#0d5e6d",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#f4f8f9"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <span>CampusFix</span>
          </div>

          <div
            style={{
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.05,
              letterSpacing: "-0.025em",
            }}
          >
            Report it. Count it. See it fixed.
          </div>

          <div
            style={{
              fontSize: "26px",
              color: "#3d5a62",
              lineHeight: 1.35,
            }}
          >
            Public board for campus issues with live-photo proof of fix.
          </div>
        </div>

        {/* Real board card preview */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "420px",
            background: "#ffffff",
            borderRadius: "20px",
            overflow: "hidden",
            boxShadow: "12px 18px 40px rgba(10, 42, 50, 0.16)",
            border: "1px solid #b8ccd1",
          }}
        >
          <div
            style={{
              height: "200px",
              background: "linear-gradient(135deg, #0d5e6d 0%, #197a8c 65%, #3aa9bc 100%)",
              display: "flex",
              alignItems: "flex-end",
              padding: "20px",
              color: "#f4f8f9",
              fontSize: "20px",
              fontWeight: 700,
            }}
          >
            Before &amp; After Proof
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "24px",
              gap: "12px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <div
                style={{
                  background: "#ddf3e7",
                  color: "#145334",
                  borderRadius: "999px",
                  padding: "6px 14px",
                  fontSize: "18px",
                  fontWeight: 700,
                }}
              >
                Verified fixed
              </div>
              <div
                style={{
                  background: "#e8f0f2",
                  color: "#3d5a62",
                  borderRadius: "999px",
                  padding: "6px 14px",
                  fontSize: "18px",
                  fontWeight: 600,
                }}
              >
                CSE
              </div>
            </div>

            <div style={{ fontSize: "30px", fontWeight: 700 }}>Ceiling Fan</div>
            <div style={{ fontSize: "20px", color: "#3d5a62" }}>
              Main Block · 1st floor · Room 101
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginTop: "8px",
                fontSize: "18px",
                color: "#094a56",
                fontWeight: 700,
              }}
            >
              <span>12 students reported</span>
              <span>Closed in 2 days</span>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
