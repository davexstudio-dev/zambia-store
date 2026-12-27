import { Geist_Mono, Montserrat } from "next/font/google"

const montserrat = Montserrat({
  subsets: ["latin", "latin-ext"],
  variable: "--font-montserrat",
})

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
})

export const htmlClassName = `h-full antialiased font-sans ${montserrat.variable} ${geistMono.variable}`
