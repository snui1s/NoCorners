import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { Hero } from "@/components/Hero";
import { How } from "@/components/How";
import { Install } from "@/components/Install";
import { Results } from "@/components/Results";
import { Skills } from "@/components/Skills";

export default function Page() {
  return (
    <>
      <Header />
      <main id="main" className="mx-auto max-w-[880px] px-5 tablet:px-8">
        <Hero />
        <How />
        <Skills />
        <Results />
        <Install />
        <Footer />
      </main>
    </>
  );
}
