import { NextRequest, NextResponse } from "next/server";

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const perfil = req.cookies.get("sessao_perfil")?.value;

  const rotaFornecedor = pathname.startsWith("/fornecedor");
  const rotaCompras = pathname.startsWith("/compras");

  if (!rotaFornecedor && !rotaCompras) {
    return NextResponse.next();
  }

  if (!perfil) {
    return NextResponse.redirect(new URL("/", req.url));
  }

  if (rotaFornecedor && perfil !== "FORNECEDOR") {
    return NextResponse.rewrite(new URL("/acesso-negado", req.url));
  }

  if (rotaCompras && perfil !== "EQUIPE_COMPRAS") {
    return NextResponse.rewrite(new URL("/acesso-negado", req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/fornecedor/:path*", "/compras/:path*"],
};
