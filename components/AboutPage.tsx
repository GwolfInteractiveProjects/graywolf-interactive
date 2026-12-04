"use client";

import "@/app/styles/pages/about.css";
import PageShell from "@/components/cine/PageShell";
import AboutHero from "@/components/pages/about/AboutHero";
import AboutStance from "@/components/pages/about/AboutStance";
import AboutPrinciples from "@/components/pages/about/AboutPrinciples";
import AboutFacts from "@/components/pages/about/AboutFacts";
import AboutPurpose from "@/components/pages/about/AboutPurpose";
import AboutFocus from "@/components/pages/about/AboutFocus";
import AboutEnd from "@/components/pages/about/AboutEnd";

/** /biz-kimiz — the studio book: a paper-forward brand book of who we are and how we work. */
export default function AboutPage() {
  return (
    <PageShell titleKey="about.metaTitle" descKey="about.metaDesc">
      <div className="ab2">
        <AboutHero />
        <AboutStance />
        <AboutPrinciples />
        <AboutFacts />
        <AboutPurpose />
        <AboutFocus />
        <AboutEnd />
      </div>
    </PageShell>
  );
}
