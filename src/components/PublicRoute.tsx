import { ReactNode } from "react";
import BottomNav from "@/components/BottomNav";

/** Storefront pages anyone can browse; sign-in is asked for only at checkout or on account pages. */
const PublicRoute = ({ children }: { children: ReactNode }) => (
  <>
    {children}
    <BottomNav />
  </>
);

export default PublicRoute;
