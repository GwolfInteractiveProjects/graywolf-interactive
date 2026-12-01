"use client";

import { useRef } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import ContactForm from "@/components/ContactForm";
import { progressOf, useScrollFrame } from "@/lib/cine/scroll";
import SplitLine from "@/components/cine/SplitLine";
import Edge from "@/components/cine/Edge";

/** Black finale. The wolf's eyes open again in the dark — the story closes where it began. */
export default function ContactFinale() {
  const { t } = useI18n();
  const ref = useRef<HTMLElement>(null);

  useScrollFrame((vh) => {
    const el = ref.current;
    if (!el) return;
    const p = progressOf(el, vh, "enter");
    // only the wolf reads it
    (el.querySelector(".cine-contact__wolf") as HTMLElement | null)?.style.setProperty("--p", p.toFixed(4));
    el.dataset.seen = p > 0.45 ? "true" : el.dataset.seen || "false";
  });

  return (
    <section className="cine-contact" id="iletisim" data-theme="dark" ref={ref} data-seen="false">
      <Edge tone="ink" shape="shard" />
      <div className="cine-contact__wolf" aria-hidden="true">
        <div className="cine-contact__face">
          <span className="cine-eye cine-eye--l" />
          <span className="cine-eye cine-eye--r" />
        </div>
      </div>
      <div className="cine-wrap cine-contact__grid">
        <div className="cine-contact__head">
          <p className="cine-label mono">
            <span className="cine-label__num">06</span> {t("cine.contact.label")}
          </p>
          <h2 className="cine-contact__title">
            <SplitLine text={t("cine.contact.l1")} index={0} />
            <SplitLine text={t("cine.contact.l2")} index={1} accent />
          </h2>
          <p className="cine-contact__lead">{t("cine.contact.lead")}</p>
          <a className="cine-contact__mail" href="mailto:hello@gwolfinteractive.com">
            hello@gwolfinteractive.com
          </a>
        </div>
        <div className="cine-contact__form">
          <ContactForm />
        </div>
      </div>
    </section>
  );
}
