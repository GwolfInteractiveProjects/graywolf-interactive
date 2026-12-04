import { notFound } from "next/navigation";

/** any other path under a language: its 404 renders in that language (app/[lang]/not-found.tsx) */
export default function Rest() {
  notFound();
}
