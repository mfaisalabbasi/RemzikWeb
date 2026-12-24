import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { PublicAnalytics } from "./PublicAnalytics";

export default function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <PublicAnalytics />
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}
