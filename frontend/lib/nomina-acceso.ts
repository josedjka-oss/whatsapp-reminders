/**
 * Acceso a la nómina. La clave vive solo en la variable NOMINA_PASSWORD de Vercel.
 * Sin esa variable (o si es muy corta) la nómina queda cerrada, nunca abierta.
 * Usa Web Crypto para servir igual en el middleware y en las rutas.
 */
export const COOKIE_NOMINA = "nomina_sesion";
export const HEADER_CLAVE_NOMINA = "x-nomina-clave";
export const DURACION_SESION_SEG = 12 * 60 * 60;
export const LARGO_MINIMO_CLAVE = 6;

const claveConfigurada = (): string | null => {
  const clave = process.env.NOMINA_PASSWORD?.trim() ?? "";
  return clave.length >= LARGO_MINIMO_CLAVE ? clave : null;
};

export const nominaConfigurada = (): boolean => claveConfigurada() !== null;

const firmar = async (texto: string, clave: string): Promise<string> => {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(`nomina:${clave}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const firma = await crypto.subtle.sign("HMAC", key, enc.encode(texto));
  return Array.from(new Uint8Array(firma))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
};

const iguales = (a: string, b: string): boolean => {
  if (a.length !== b.length) return false;
  let dif = 0;
  for (let i = 0; i < a.length; i += 1) dif |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return dif === 0;
};

/** Los encabezados HTTP no admiten tildes ni eñes: Turnos la envía codificada. */
export const claveDeEncabezado = (valor: string | null): string => {
  try {
    return decodeURIComponent(valor ?? "");
  } catch {
    return "";
  }
};

export const claveCorrecta = async (recibida: string | null | undefined): Promise<boolean> => {
  const clave = claveConfigurada();
  if (!clave || !recibida) return false;
  const [a, b] = await Promise.all([
    firmar("comparar", recibida.trim()),
    firmar("comparar", clave),
  ]);
  return iguales(a, b);
};

export const crearSesion = async (): Promise<string | null> => {
  const clave = claveConfigurada();
  if (!clave) return null;
  const vence = Date.now() + DURACION_SESION_SEG * 1000;
  return `${vence}.${await firmar(`sesion:${vence}`, clave)}`;
};

export const sesionValida = async (valor: string | null | undefined): Promise<boolean> => {
  const clave = claveConfigurada();
  if (!clave || !valor) return false;
  const [vence, firma] = valor.split(".");
  if (!/^\d+$/.test(vence ?? "") || !firma || Number(vence) < Date.now()) return false;
  return iguales(firma, await firmar(`sesion:${vence}`, clave));
};
