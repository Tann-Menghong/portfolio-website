# Portfolio

A portfolio site you host yourself and edit in the browser. Pages, projects, posts, pictures, colors, fonts and wording are all kept in a database, and the admin at `/admin` changes them. Once it runs, you don't need to touch the code.

![The home page of a new site](docs/home.png)

![Editing the home page in the admin](docs/editor.png)

## Try it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. The first visit asks for your name, an email and a password, and lets you pick a look. Then you're in the admin.

A new site is filled with sample projects and posts, so you can see how everything looks. Edit them or remove them all with one button on the Overview page.

## What you can change

- **Pages.** Make as many as you like, from nine templates or from scratch. A page is a stack of sections that you add, reorder, duplicate, hide and delete next to a live preview. Click any text in the preview and type.
- **Sections.** There are 32 kinds, among them hero, projects, services, prices, timeline, people, testimonials, gallery, before and after, map, form, questions, columns, downloads and custom HTML. Most have several layouts, and each has its own background color or picture, edge, height, spacing and width.
- **Projects and posts.** Rich text with pictures, video and highlighted code, plus covers, galleries, tags, drafts and previews. Posts can be scheduled, and there's an RSS feed.
- **Collections.** Anything else you want to list, such as talks, publications, books, photos, events or products. You choose the fields. Visitors can search, filter and sort the list, and each entry can have a page of its own.
- **Forms.** Build your own with 13 kinds of questions. Answers land in the inbox, and you can download them as a spreadsheet.
- **Passwords.** Show a page or project only to the people you give a password to.
- **Design.** Start from one of 16 looks, shuffle one, or take the colors from a picture. Then change the colors for light and dark mode, the fonts (33 are included, or use any Google font or your own file), corners, buttons, spacing, movement and artwork, or write your own CSS. Save the looks you like, or share them as a file.
- **Header, footer and wording.** The menu, logo, social links and an announcement bar, and every label visitors see, so the site can be in any language.
- **Search and sharing.** Titles, descriptions, share pictures, icon and site address.

Projects and posts without a picture get artwork drawn in your colors.

The admin also has an inbox for messages, a media library that resizes pictures for every screen, view counts without cookies, earlier versions of your pages and design, and backups.

## Put it online

In production, the setup page asks for a **setup code**, so nobody else can claim your site first. The server writes it to its log when you open that page. To choose the code yourself, set `SETUP_CODE`.

### On your own server, with Docker

Point your domain at the server, open ports 80 and 443, then run:

```bash
git clone https://github.com/tann-menghong/portfolio-website.git
cd portfolio-website
echo "DOMAIN=portfolio.example.com" >> .env
docker compose up -d --build
```

Open `https://portfolio.example.com`. The certificate is taken care of. For the setup code, run:

```bash
docker compose logs site
```

Everything you create is in the `data` volume, which stays when you update:

```bash
git pull && docker compose up -d --build
```

### On your own server, without Docker

```bash
npm ci
npm run build
npm start
```

The site listens on port 3000 and keeps its data in `data/portfolio.db`. Put a web server with HTTPS in front of it. [Caddy](https://caddyserver.com) works as it is. With nginx, pass on `Host`, `X-Forwarded-For` and `X-Forwarded-Proto`, and set `client_max_body_size 30m` so uploads get through.

### On Vercel

1. [Import the repository](https://vercel.com/new) and deploy it.
2. Install [Turso Cloud](https://vercel.com/marketplace/tursocloud) from the Vercel Marketplace, create a database and connect it to the project. Vercel has no permanent disk, so the data has to live there.
3. Deploy again and open the site. The setup code is in the project's logs.

Uploads are limited to 4 MB per file on Vercel, and to 25 MB elsewhere.

Other hosts without a permanent disk work the same way: create a [libSQL](https://docs.turso.tech/libsql) database and set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.

### Settings for the server

All of these are optional on a host with a disk. Set them in the host's dashboard, or copy `.env.example` to `.env`.

| Name | What it does |
| --- | --- |
| `DATABASE_URL` | Where the data lives. Without it, `file:./data/portfolio.db`. |
| `DATABASE_AUTH_TOKEN` | The token for a hosted database. |
| `SETUP_CODE` | The code the setup page asks for. |
| `SMTP_URL` | Sends you an email when someone uses one of your forms, for example `smtps://user:password@smtp.example.com:465`. Messages are kept in the admin either way. |
| `MAIL_FROM` | The sender of those emails, for example `Portfolio <website@example.com>`. |

Once the site is online, set its address under Settings, Search and sharing. Search engines and link previews use it.

## Backups

Settings, Backup downloads one file with your content, design, settings and media. Restoring it on another server moves the site there. Messages, view counts and your sign-in aren't in it. Keep the file private: drafts and pages with a password are in it too.

## Pages with a password

Make a password under Settings, Passwords. Then choose it in the page's settings or in the project's form. Until visitors enter it, the site sends them only the name, and for a project also the summary and cover. Search engines are told to skip the page.

Pictures and files have addresses of their own. Nobody can guess them, but someone you let in could pass one on.

## Forgot your password?

Run this where the site runs. It prints a new password and signs out every device.

```bash
npm run admin:reset
# With Docker:
docker compose exec site node scripts/reset-admin.mjs
```

On Vercel, run it on your own computer with the project's `DATABASE_URL` and `DATABASE_AUTH_TOKEN` (or the `TURSO_` ones) in `.env`.

## Working on the code

It's a [Next.js](https://nextjs.org) app in TypeScript, with [Drizzle](https://orm.drizzle.team) and SQLite.

| Folder | What's in it |
| --- | --- |
| `src/app` | Routes: the public site, the admin, the editor's preview and the API |
| `src/site` | Everything visitors see, with plain CSS in `site.css` and the files beside it |
| `src/admin` | Everything you see in the admin, with Tailwind |
| `src/lib/content` | What sections, projects, posts, collections and settings are made of |
| `src/lib/theme` | Looks, colors, fonts and the CSS made from them |
| `src/server` | Sign-in, saving, media, email and backups |
| `src/db` | Tables and sample content |
| `drizzle` | Database migrations, which the site runs by itself |

```bash
npm test            # unit tests
npm run typecheck
npm run lint
npm run db:generate # after changing src/db/schema.ts
```

### Adding a kind of section

1. Describe it in one of the files in `src/lib/content/sections`: its label, its data and the fields for editing it. The admin builds the form from this.
2. Write its component in `src/site/sections` and add it to `index.tsx` there.
3. Draw its thumbnail in `src/admin/editor/wireframes.tsx`.

TypeScript points out whichever step is missing.

### Custom CSS

The site's styles are in cascade layers, so CSS you write in the admin always wins without `!important`. Class names are plain (`.section-hero`, `.btn`, `.card`), and the theme's values are custom properties (`--accent`, `--bg`, `--text`).

## License

The fonts in `public/fonts` are under the SIL Open Font License. See the [license file](public/fonts/LICENSE.txt) there.
