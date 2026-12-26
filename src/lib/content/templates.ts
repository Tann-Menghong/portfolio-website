import { newId } from "@/lib/id";
import { createSection, type Section } from "./sections";

/** Starting points for a new page. Every section in them can be changed or removed. */

export type Template = { id: string; label: string; description: string; title: string; create: () => Section[] };

const link = (label: string, href: string) => ({ label, href, newTab: false });

const opening = (heading: string, text = "") =>
  createSection("hero", { layout: "statement", heading, text, showStatus: false, primary: link("", "") }, { bottom: "none" });

export const TEMPLATES: Template[] = [
  {
    id: "blank",
    label: "Blank",
    description: "One text section. Add whatever you like.",
    title: "New page",
    create: () => [createSection("text", { heading: "New page" })],
  },
  {
    id: "about",
    label: "About",
    description: "Your story, experience and skills.",
    title: "About",
    create: () => [
      opening("About me"),
      createSection("about", { heading: "" }),
      createSection("timeline"),
      createSection("skills", {}, { tone: "soft" }),
      createSection("cta"),
    ],
  },
  {
    id: "services",
    label: "Services",
    description: "What you offer, common questions and a way to get in touch.",
    title: "Services",
    create: () => [
      opening("How I can help", "A sentence on the kind of work you take on, and who it suits."),
      createSection("services", { heading: "", layout: "rows" }),
      createSection("testimonials", {}, { tone: "soft" }),
      createSection("faq"),
      createSection("contact"),
    ],
  },
  {
    id: "prices",
    label: "Prices",
    description: "Packages, how it works, and answers before anyone asks.",
    title: "Prices",
    create: () => [
      opening("What it costs", "Say what’s included in every price, so people can compare."),
      createSection("pricing", { heading: "" }),
      createSection("steps", {}, { tone: "soft" }),
      createSection("faq"),
      createSection("cta"),
    ],
  },
  {
    id: "links",
    label: "Links",
    description: "One short page for the link in your social profiles.",
    title: "Links",
    create: () => [createSection("links")],
  },
  {
    id: "contact",
    label: "Contact",
    description: "A form and your details.",
    title: "Contact",
    create: () => [createSection("contact", { heading: "Get in touch" }), createSection("divider")],
  },
  {
    id: "brief",
    label: "Project brief",
    description: "Questions for new clients, with a word on what happens next.",
    title: "Start a project",
    create: () => [
      createSection("form", { layout: "below" }, { width: "narrow" }),
      createSection("steps", { heading: "What happens next" }, { tone: "soft" }),
    ],
  },
  {
    id: "cv",
    label: "CV",
    description: "Experience, education, skills and languages in one place.",
    title: "CV",
    create: () => [
      opening("Curriculum vitae", "Add a two-line summary of who you are professionally."),
      createSection("timeline", { heading: "Experience" }),
      createSection("timeline", {
        heading: "Education",
        items: [{ id: newId(), period: "Year – year", title: "Degree or course", place: "School", text: "" }],
      }),
      createSection("skills", { heading: "Skills", layout: "chips" }, { tone: "soft" }),
      createSection("levels"),
    ],
  },
  {
    id: "gallery",
    label: "Gallery",
    description: "A wall of images with a short introduction.",
    title: "Gallery",
    create: () => [opening("Gallery", "Say what people are looking at."), createSection("gallery", { heading: "" })],
  },
];
