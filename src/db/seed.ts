import type { Db } from "./index";
import { createSection, type Section } from "@/lib/content/sections";
import { EMPTY_SEO, type LinkValue, type RawSection } from "@/lib/content/values";
import { parseSite } from "@/lib/content/site";
import { newId } from "@/lib/id";
import * as schema from "./schema";

/*
 * Starter content. Projects and posts are marked as samples so the admin can
 * offer to clear them. Anything about the owner's own life is left as a plain
 * prompt to fill in; the site never invents facts about a real person.
 */

const link = (label: string, href: string): LinkValue => ({ label, href, newTab: false });
const raw = (sections: Section[]): RawSection[] => sections as unknown as RawSection[];

const TIMELINE = [
  { id: newId(), period: "Year – now", title: "Your current role", place: "Company", text: "What you’re responsible for, in a line or two." },
  { id: newId(), period: "Year – year", title: "The role before that", place: "Company", text: "Something you finished, fixed or changed while you were there." },
  { id: newId(), period: "Year – year", title: "What you studied", place: "School", text: "Leave this out if your work says enough." },
];

const SKILLS = [
  { id: newId(), title: "Interface", skills: ["TypeScript", "React", "Next.js", "CSS", "Accessibility"] },
  { id: newId(), title: "Behind it", skills: ["Node.js", "SQL", "REST APIs", "Testing"] },
  { id: newId(), title: "Design", skills: ["Figma", "Prototyping", "Design systems"] },
  { id: newId(), title: "Day to day", skills: ["Git", "Docker", "Code review", "Writing docs"] },
];

function homeSections(): Section[] {
  return [
    createSection("hero", {
      heading: "I design and build things for the web.",
      text: "I care about the parts people notice without knowing why: quick pages, clear words, and screens that make sense the first time.",
      primary: link("See my work", "/projects"),
      secondary: link("Get in touch", "/#contact"),
    }),
    createSection("projects", { heading: "Selected work", source: "featured", layout: "mosaic", link: link("All projects", "/projects") }),
    createSection(
      "about",
      {
        heading: "A bit about me",
        body: "<p>I like the early part of a project, when things are still unclear. I ask a lot of questions, sketch before I open an editor, and put something real in front of people as soon as I can.</p><p>Outside work, tell people one true thing about you here. What you cook, fix, read or play says more than a list of adjectives.</p>",
        facts: [
          { id: newId(), label: "Based in", value: "Your city" },
          { id: newId(), label: "Works with", value: "Small teams and founders" },
        ],
        link: link("More about me", "/about"),
      },
      { tone: "soft" },
    ),
    createSection("skills", { heading: "What I work with", groups: SKILLS }),
    createSection("timeline", { heading: "Where I’ve been", items: TIMELINE }),
    createSection("posts", { heading: "Writing", limit: 3, link: link("All posts", "/blog") }),
    createSection(
      "contact",
      {
        heading: "Tell me what you’re working on",
        text: "A sentence or two is enough to start. I read everything and reply to real people.",
      },
      { tone: "accent" },
    ),
  ];
}

const GUIDE = `<p><em>This is a sample project. Open it in the admin to replace it with your own, or delete it.</em></p>
<h2>The problem</h2>
<p>Start with the situation, not the solution. Who had the problem, what was it costing them, and why did it matter now? Two short paragraphs is usually enough.</p>
<h2>What I did</h2>
<p>Walk through the decisions that shaped the result. Say what you tried that didn’t work. People hiring you want to see how you think, so leave the messy middle in.</p>
<ul><li>What you were responsible for, and what others did</li><li>The constraint that shaped the work most</li><li>One choice you’d defend, and why</li></ul>
<h2>What changed</h2>
<p>End with evidence. A number is good if you have an honest one. A sentence from someone who uses it is just as good.</p>`;

const PROJECTS = [
  {
    slug: "fernway",
    title: "Fernway",
    summary: "Trip planning for people who would rather take the train.",
    tags: ["Web app", "Maps"],
    tools: ["Next.js", "PostGIS", "MapLibre"],
    role: "Design and development",
    year: "2026",
    featured: true,
  },
  {
    slug: "slowdown",
    title: "Slowdown",
    summary: "A browser extension that makes distracting sites load slowly, on purpose.",
    tags: ["Side project", "Tools"],
    tools: ["TypeScript", "WebExtensions"],
    role: "Everything",
    year: "2026",
    featured: true,
  },
  {
    slug: "open-harbour",
    title: "Open Harbour",
    summary: "A live map of free berths for a small fishing port, readable from a wheelhouse in the rain.",
    tags: ["Web app", "Public service"],
    tools: ["SvelteKit", "SQLite", "MQTT"],
    role: "Front-end lead",
    year: "2025",
    featured: true,
  },
  {
    slug: "tally",
    title: "Tally",
    summary: "Invoicing for one-person businesses, reduced to three screens.",
    tags: ["Product", "Design system"],
    tools: ["React", "Node.js", "Stripe"],
    role: "Product design",
    year: "2025",
    featured: true,
  },
  {
    slug: "paper-weather",
    title: "Paper Weather",
    summary: "A tiny printer that hands you tomorrow’s forecast before you leave the house.",
    tags: ["Side project", "Hardware"],
    tools: ["Python", "Raspberry Pi"],
    role: "Everything",
    year: "2024",
    featured: false,
  },
];

const POSTS = [
  {
    slug: "how-this-site-works",
    title: "How this site works",
    excerpt: "A quick tour of what you can change here, and where to find it.",
    tags: ["Guide"],
    daysAgo: 1,
    body: `<p>Every page on this site is a stack of sections. You can add, remove, reorder and restyle all of them in the visual editor and watch the page change as you go. Nothing goes live until you press Save.</p>
<h2>Where things live</h2>
<ul><li><strong>Pages</strong> opens the visual editor. Click anything in the preview to edit it.</li><li><strong>Design</strong>, inside the editor, sets colours, type, shape and motion for the whole site. Pick a preset, then make it yours.</li><li><strong>Projects</strong> and <strong>Posts</strong> hold your work and writing. Sections pull from them automatically.</li><li><strong>Messages</strong> collects everything sent through the contact form.</li></ul>
<h2>The artwork</h2>
<p>The poster on the home page is your name, set in an alphabet drawn for this site. Projects without a cover get a pattern made from their title. Change a name and the picture changes with it, and every picture follows your theme.</p>
<p>When you’ve got the hang of it, delete this post and write your first one.</p>`,
  },
  {
    slug: "writing-a-case-study-people-finish",
    title: "Writing a case study people finish",
    excerpt: "Most portfolio write-ups bury the interesting part. Here’s a shape that doesn’t.",
    tags: ["Writing", "Portfolio"],
    daysAgo: 12,
    body: `<p>Someone reading your portfolio has a dozen more tabs open. They’ll give you about a minute before they decide whether to read properly. Spend it well.</p>
<h2>Lead with what changed</h2>
<p>Put the outcome in the first two sentences. "Cut checkout from six steps to two, and support tickets halved" earns the next paragraph. "This project was an exciting opportunity" doesn’t.</p>
<h2>Show one hard decision</h2>
<p>Process diagrams look the same in every portfolio. A real decision doesn’t. Pick a moment where two reasonable options were on the table, say which you chose, and what you gave up for it.</p>
<blockquote><p>If you can swap your name for someone else’s and the case study still makes sense, it isn’t specific enough yet.</p></blockquote>
<h2>Be exact about your part</h2>
<p>"We" is generous but unhelpful. Say what the team did, then say what you did. Nobody minds that you didn’t do everything.</p>
<h2>Stop early</h2>
<p>When you’ve made your point, finish. A short case study with one clear idea beats a long one with nine.</p>`,
  },
  {
    slug: "small-things-that-make-a-page-feel-fast",
    title: "Small things that make a page feel fast",
    excerpt: "Three changes that take an afternoon and that people actually notice.",
    tags: ["Front end", "Performance"],
    daysAgo: 30,
    body: `<p>Speed scores are useful, but people judge a page by whether it jumps around and whether it answers when they tap. Both are cheap to fix.</p>
<h2>Reserve space for images</h2>
<p>Give every image a width and height. The browser works out the shape before the file arrives, so text stops leaping down the page.</p>
<pre><code class="language-html">&lt;img src="/harbour.webp" width="1600" height="900" alt="Boats at dusk" loading="lazy"&gt;</code></pre>
<h2>Respond before you know the answer</h2>
<p>When someone presses a button, change something immediately. It doesn’t have to be the result. It has to be proof that you heard them.</p>
<pre><code class="language-ts">button.addEventListener("click", async () =&gt; {
  button.disabled = true;
  button.textContent = "Saving…";
  await save();
  button.textContent = "Saved";
});</code></pre>
<h2>Load fewer fonts</h2>
<p>Two families and one variable file each will do nearly everything. Preload the one used in your headline and let the rest arrive when they arrive.</p>`,
  },
];

export async function seed(db: Db): Promise<void> {
  const now = new Date();
  const stamps = { createdAt: now, updatedAt: now };
  const page = (slug: string, title: string, sections: Section[], description: string) => ({
    id: newId(),
    slug,
    title,
    status: "published" as const,
    sections: raw(sections),
    seo: { ...EMPTY_SEO, description },
    ...stamps,
  });

  const site = parseSite({
    header: {
      links: [
        { id: newId(), ...link("Work", "/projects") },
        { id: newId(), ...link("About", "/about") },
        { id: newId(), ...link("Writing", "/blog") },
        { id: newId(), ...link("Contact", "/#contact") },
      ],
    },
    seo: { description: "Selected projects, writing and ways to get in touch." },
  });
  // Labels only store what differs from the built-in wording.
  const stored = { ...site, labels: {} };

  await db.batch([
    db.insert(schema.settings).values(
      Object.entries(stored).map(([key, value]) => ({ key, value, updatedAt: now })),
    ),
    db.insert(schema.pages).values([
      page("", "Home", homeSections(), ""),
      page(
        "projects",
        "Work",
        [
          createSection("projects", {
            heading: "Work",
            intro: "Things I’ve designed, built or helped along.",
            source: "all",
            layout: "grid",
            filter: true,
            link: link("", ""),
          }),
        ],
        "Projects, side projects and experiments.",
      ),
      page(
        "about",
        "About",
        [
          createSection("about", {
            heading: "I make software that’s pleasant to use",
            body: "<p>Use this page for the longer version. How you got into this, the kind of work you want more of, and what people can expect when they work with you.</p><p>Write it the way you’d explain it to someone you just met. If a sentence could sit on anybody’s website, cut it.</p>",
          }),
          createSection("timeline", {
            heading: "Experience",
            layout: "line",
            items: TIMELINE.map((entry) => ({ ...entry, id: newId() })),
          }),
          createSection("skills", { heading: "Tools", layout: "chips", groups: SKILLS.map((g) => ({ ...g, id: newId() })) }, { tone: "soft" }),
          createSection("cta", {
            heading: "Think we’d work well together?",
            text: "I’m happy to talk, even if the idea is still half-formed.",
            primary: link("Send me a message", "/#contact"),
          }),
        ],
        "Who I am, what I’ve done and how I work.",
      ),
      page(
        "blog",
        "Writing",
        [
          createSection("posts", {
            heading: "Writing",
            intro: "Notes on things I’ve learned the slow way.",
            limit: 0,
            link: link("", ""),
          }),
        ],
        "Notes on design, code and making things.",
      ),
    ]),
    db.insert(schema.projects).values(
      PROJECTS.map((project, position) => ({
        ...project,
        id: newId(),
        body: GUIDE,
        cover: null,
        gallery: [],
        client: "",
        links: [],
        status: "published" as const,
        position,
        sample: true,
        seo: EMPTY_SEO,
        ...stamps,
      })),
    ),
    db.insert(schema.posts).values(
      POSTS.map(({ daysAgo, ...post }) => ({
        ...post,
        id: newId(),
        cover: null,
        status: "published" as const,
        publishedAt: new Date(now.getTime() - daysAgo * 86_400_000),
        sample: true,
        seo: EMPTY_SEO,
        ...stamps,
      })),
    ),
  ]);
}
