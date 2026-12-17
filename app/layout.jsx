import "./globals.css";

export const metadata = {
  title:"Frostfire: The Christmas Games",
  description:"Speel je een weg door de winterwereld en leer blind typen."
};

export default function RootLayout({children}) {
  return <html lang="nl"><body>{children}</body></html>;
}
