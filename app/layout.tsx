import "./globals.css";
export const metadata = { title: "Swipe Predictor", description: "Predict where viewers swipe away from a micro-drama script, before it is shot." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
