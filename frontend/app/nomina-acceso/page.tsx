"use client";

import { FormEvent, useState } from "react";

/** Solo páginas protegidas de este sitio, para no redirigir a otro. */
const destinoSeguro = (): string => {
  const volver = new URLSearchParams(window.location.search).get("volver") ?? "";
  return /^\/(nomina|messages|reminders|contacts|chat)(\/|\?|$)/.test(volver) ? volver : "/nomina";
};

export default function NominaAccesoPage() {
  const [clave, setClave] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setEnviando(true);
    setError("");
    try {
      const res = await fetch("/api/nomina-acceso", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clave }),
      });
      if (res.ok) {
        window.location.assign(destinoSeguro());
        return;
      }
      const data = await res.json().catch(() => ({}));
      setError(data.error || "No se pudo entrar.");
    } catch {
      setError("Sin conexión. Intenta de nuevo.");
    }
    setEnviando(false);
  };

  return (
    <main className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-white rounded-xl shadow p-6">
        <h1 className="text-xl font-bold text-gray-900 mb-2">Acceso</h1>
        <label htmlFor="clave" className="block text-gray-600 mb-2">
          Clave de la nómina
        </label>
        <input
          id="clave"
          type="password"
          autoComplete="current-password"
          autoFocus
          required
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-gray-900"
        />
        <p role="alert" className="text-red-600 text-sm min-h-[1.5rem] mt-2">
          {error}
        </p>
        <button
          type="submit"
          disabled={enviando}
          className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold rounded-lg py-2"
        >
          {enviando ? "Entrando…" : "Entrar"}
        </button>
      </form>
    </main>
  );
}
