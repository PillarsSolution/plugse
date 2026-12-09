import Image from "next/image";

export default function HomePage() {
  return (
    <main style={{ display: "grid", placeItems: "center", minHeight: "100vh", gap: 16 }}>
      <div style={{ display: "grid", justifyItems: "center", gap: 16 }}>
        <Image src="/plugse-logo.svg" alt="Plugse" width={240} height={64} priority />
        <p>Gente certa, vaga certa. Em construção.</p>
      </div>
    </main>
  );
}
