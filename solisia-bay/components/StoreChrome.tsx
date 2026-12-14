import type { ReactNode } from "react";
import CartDrawer from "./CartDrawer";
import Footer from "./Footer";
import Header from "./Header";

export function StoreChrome({
  children,
  announcement,
  freeShipping,
  email,
}: {
  children: ReactNode;
  announcement: string;
  freeShipping: number;
  email: string;
}) {
  return (
    <>
      <Header announcement={announcement} freeShipping={freeShipping} email={email} />
      <main id="main">{children}</main>
      <Footer email={email} />
      <CartDrawer />
    </>
  );
}
