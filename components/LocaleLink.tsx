"use client";

import NextLink from "next/link";
import { forwardRef, type ComponentProps } from "react";
import { useI18n } from "@/components/providers/I18nProvider";
import { localizePath } from "@/lib/i18n/locale";

/**
 * next/link that stays in the current language: "/hizmetler" becomes "/en/hizmetler" on the
 * English pages. Hashes, external links and file paths pass through unchanged.
 */
const LocaleLink = forwardRef<HTMLAnchorElement, ComponentProps<typeof NextLink>>(function LocaleLink(
  { href, ...rest },
  ref,
) {
  const { lang } = useI18n();
  const to = typeof href === "string" ? localizePath(href, lang) : href;
  return <NextLink ref={ref} href={to} {...rest} />;
});

export default LocaleLink;
