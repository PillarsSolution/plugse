import Image from "next/image";

/** Logo do menu lateral: colorido no tema claro e negativo no escuro (a troca é feita no CSS do pl-nav). */
export function LogoMenu() {
  const props = { alt: "Plugse", width: 125, height: 40, style: { width: "auto", height: 40 } };
  return (
    <>
      <Image {...props} src="/plugse-logo.svg" className="pl-nav__logo-claro" priority />
      <Image {...props} src="/plugse-logo-negativo.svg" className="pl-nav__logo-escuro" alt="" />
    </>
  );
}
