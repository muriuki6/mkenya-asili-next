"use client";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en-KE">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#FBF7F2", color: "#1a1212", margin: 0 }}>
        <main role="alert" style={{ maxWidth: 560, margin: "20vh auto", padding: "0 24px" }}>
          <h1 style={{ fontSize: 28 }}>Mkenya Asili is having trouble</h1>
          <p>Something went wrong on our side. Please try again in a moment.</p>
          <button onClick={reset} style={{ minHeight: 44, padding: "0 20px", background: "#A81C28", color: "#fff", border: 0, borderRadius: 10, fontSize: 16 }}>Try again</button>
        </main>
      </body>
    </html>
  );
}
