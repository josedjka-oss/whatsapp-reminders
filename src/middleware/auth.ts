import { timingSafeEqual, createHash } from "crypto";
import { Request, Response, NextFunction } from "express";

const deEntorno = (nombre: string): string => process.env[nombre]?.trim() ?? "";

const claveAdmin = (): string => deEntorno("ADMIN_PASSWORD") || deEntorno("AI_ADMIN_KEY");

const huella = (valor: string): Buffer => createHash("sha256").update(valor).digest();

const coincide = (recibida: string, valida: string): boolean =>
  timingSafeEqual(huella(recibida), huella(valida));

const claveRecibida = (req: Request): string => {
  const propia = req.headers["x-admin-password"];
  if (typeof propia === "string" && propia.trim()) return propia.trim();
  return req.headers.authorization?.replace(/^Bearer\s+/i, "").trim() ?? "";
};

/** Sin clave configurada en el servidor la ruta queda cerrada, nunca abierta. */
const exigir =
  (clavesValidas: () => string[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    const validas = clavesValidas().filter(Boolean);
    if (!validas.length) {
      return res.status(503).json({
        error: "Falta configurar ADMIN_PASSWORD en el servidor.",
      });
    }
    const recibida = claveRecibida(req);
    if (recibida && validas.some((valida) => coincide(recibida, valida))) return next();
    return res.status(401).json({
      error: "No autorizado",
      message: "Se requiere autenticación",
    });
  };

/** Página de administración (Vercel envía la clave desde su servidor). */
export const requireAuth = exigir(() => [claveAdmin()]);

/** Igual que la anterior, y además acepta la clave que ya usa Turnos. */
export const requireAuthOTurnos = exigir(() => [
  claveAdmin(),
  deEntorno("INTEGRATION_FIREBASE_SECRET"),
]);
