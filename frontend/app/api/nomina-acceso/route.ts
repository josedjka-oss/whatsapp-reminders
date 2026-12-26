import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NOMINA,
  DURACION_SESION_SEG,
  claveCorrecta,
  crearSesion,
  nominaConfigurada,
} from "@/lib/nomina-acceso";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!nominaConfigurada()) {
    return NextResponse.json(
      { error: "Falta configurar NOMINA_PASSWORD (mínimo 6 caracteres) en Vercel." },
      { status: 503 }
    );
  }
  const body = await request.json().catch(() => null);
  const clave = typeof body?.clave === "string" ? body.clave : "";
  if (!(await claveCorrecta(clave))) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return NextResponse.json({ error: "Clave incorrecta." }, { status: 401 });
  }
  const sesion = await crearSesion();
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NOMINA, sesion ?? "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: DURACION_SESION_SEG,
  });
  return res;
}
