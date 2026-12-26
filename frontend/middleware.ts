import { NextRequest, NextResponse } from "next/server";
import { COOKIE_NOMINA, sesionValida } from "@/lib/nomina-acceso";

/** Recibos que el empleado abre desde WhatsApp: llevan su propio token. */
const esReciboPublico = (ruta: string): boolean =>
  /^\/nomina\/(recibo|vacaciones\/recibo)\/[^/]+\/?$/.test(ruta);

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (esReciboPublico(pathname)) return NextResponse.next();
  if (await sesionValida(request.cookies.get(COOKIE_NOMINA)?.value)) return NextResponse.next();

  const destino = new URL("/nomina-acceso", request.url);
  destino.searchParams.set("volver", `${pathname}${search}`);
  return NextResponse.redirect(destino);
}

export const config = { matcher: ["/nomina", "/nomina/:path*"] };
