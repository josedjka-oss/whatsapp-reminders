import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NOMINA,
  HEADER_CLAVE_NOMINA,
  claveCorrecta,
  claveDeEncabezado,
  sesionValida,
} from "@/lib/nomina-acceso";

/** Recibos que el empleado abre desde WhatsApp: llevan su propio token. */
const esReciboPublico = (ruta: string): boolean =>
  /^\/nomina\/(recibo|vacaciones\/recibo)\/[^/]+\/?$/.test(ruta);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (esReciboPublico(pathname)) return NextResponse.next();
  if (await sesionValida(request.cookies.get(COOKIE_NOMINA)?.value)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    const clave = claveDeEncabezado(request.headers.get(HEADER_CLAVE_NOMINA));
    if (await claveCorrecta(clave)) return NextResponse.next();
    return NextResponse.json({ ok: false, error: "Clave requerida o incorrecta." }, { status: 401 });
  }

  const destino = new URL("/nomina-acceso", request.url);
  destino.searchParams.set("volver", `${pathname}${search}`);
  return NextResponse.redirect(destino);
}

export const config = {
  matcher: [
    "/nomina/:path*",
    "/messages/:path*",
    "/reminders/:path*",
    "/contacts/:path*",
    "/chat/:path*",
    "/api/messages/:path*",
    "/api/reminders/:path*",
    "/api/contacts/:path*",
    "/api/turnos/:path*",
  ],
};
