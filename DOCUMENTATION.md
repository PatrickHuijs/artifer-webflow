# Artifer website documentation

How the Artifer website is built in Webflow and how to update it. For the scripts and how to change them, see [README.md](README.md). Working with an AI assistant on the code? Point it to [AGENTS.md](AGENTS.md).

## Contents

- [The short version](#the-short-version)
- [Where everything lives](#where-everything-lives)
- [Pages](#pages)
- [Editing text, buttons and images](#editing-text-buttons-and-images)
- [CMS](#cms)
- [Building a new page](#building-a-new-page)
- [Components](#components)
- [Design system](#design-system)
- [Publishing and backups](#publishing-and-backups)
- [Contact form](#contact-form)
- [Analytics](#analytics)
- [SEO](#seo)
- [Custom code](#custom-code)
- [Going live on artifer.partners](#going-live-on-artiferpartners)

## The short version

| I want to | Go to |
|---|---|
| Change text or a button | Click the element on the page, edit its properties in the right panel |
| Add an article or video | CMS > Insights |
| Add or remove a vacancy | CMS > Vacancies |
| Add a team member | CMS > Team |
| Add a client logo | CMS > Clients |
| Add a testimonial | CMS > Testimonials |
| Build a new page | Pages > new page from the template "Default page" |
| Change an animation or other script | This repo, see [README.md](README.md) |

Always publish to staging first, check the page there, then publish to the live domain.

## Where everything lives

| What | Where |
|---|---|
| Pages, content, styling (CSS) | Webflow |
| Custom JavaScript | This repo, loaded through jsDelivr |
| Videos | Bunny.net (Webflow's CMS does not host video files) |
| Analytics | Umami Cloud |
| Booking link | cal.eu/artifer |
| Staging | https://artifer-staging.webflow.io |

## Pages

| Page | URL | What is on it |
|---|---|---|
| Home | `/` | Intro animation, hero with two logo rows, services, testimonials, results, how we work, team, contact form, three insights |
| Insights | `/insights` | All insights, newest first |
| Insight | `/insights/[slug]` | The article or video pop-up. Every insight has its own URL to share |
| Careers | `/careers` | Hero, why Artifer, application process, vacancies, open application |
| Contact | `/contact` | Contact form, logo bar, contact details |
| Privacy | `/privacy` | Privacy policy |
| 404 | | Shown for a URL that does not exist |
| Styleguide | `/styleguide/...` | Documentation page, plus drafts with the colours, typography and elements. Internal, not linked in the menu |

The draft page "Default page" is the template for new pages. Keep it.

## Editing text, buttons and images

1. Open the page in Webflow and click the element once.
2. Its options show in the right panel: title, paragraph, button text, link, visibility.
3. Publish to staging and check the result there.

Good to know:

- **Green** elements are components. A text you change on one instance changes only there. Changing the component itself (double-click) changes it everywhere it is used.
- **Purple** elements come from the CMS. Edit the CMS item, not the page.
- Elements can often be hidden with a visibility toggle instead of deleted.
- Moving effects (dither wave, intro, sliders) do not run in the Designer. Staging shows the real result.

**Images:** upload to the Assets panel, select the image and choose Compress, then pick it on the element. CMS images go straight into the CMS item. Use SVG for icons and logos, and PNG only for images that need transparency.

**Careers hero image:** click the hero on Careers and set the Image property.

## CMS

Required fields are marked in Webflow; everything else is optional. To start from an existing item, open it and choose Duplicate.

Every **Order** field sorts from low to high and accepts decimals, so 1.5 goes between 1 and 2 without renumbering the rest.

### Insights

| Field | What it does |
|---|---|
| Title | Title on the card and in the pop-up |
| Type | Article opens the article pop-up, Video opens the video pop-up |
| Summary | One or two sentences, on the card and as the intro |
| Author | Shown as "Written by". Comes from Team |
| Published date | Sorts the insights, newest first |
| Read time | Minutes, articles only |
| Body | The article text. Leave empty for videos |
| Thumbnail | Card image, 16:10, at least 1200px wide. Also the video poster and the image shown when the link is shared |
| Video URL | Videos only: the direct MP4 link from Bunny |
| Meta title | Title in Google and social previews, max 60 characters |
| Meta description | Description in Google and social previews, max 155 characters |
| Featured | Shows the insight as the black tile on the Insights page |
| Show on homepage | Puts the insight on Home |

- **Home has three spots.** With more than three insights switched on, the three newest show.
- **Fill in both meta fields.** They have no fallback: empty means no title or description in Google.
- **Changing a slug breaks links that were already shared.** Add a redirect when you do (Site settings > Publishing > 301 redirects).

**Adding a video insight:** upload the video to Bunny, copy the direct MP4 link, set Type to Video and paste the link in Video URL.

**Adding a video inside an article:** place the component "Video" in the Body and paste the Bunny MP4 link in its Video URL. It plays muted, on a loop, with controls.

**Adding a code block or prompt inside an article:** add an HTML embed in the Body with this markup:

```html
<pre class="insight-article_code"><code>Your code or prompt</code></pre>
```

### Vacancies

Vacancies show as accordions on Careers, sorted by Order. The page uses these fields:

| Field | What it does |
|---|---|
| Title | Job title |
| Summary | One line under the title in the closed accordion |
| Description | Full text when the accordion opens: headings, lists, images, embeds |
| Order | Position in the list |

Location, Employment type, Date posted, Apply email and the meta fields are stored but not shown, because vacancies have no page of their own. Put the location and how to apply in the Description.

To take a vacancy offline, set it to draft or archive it, then publish.

### Team

| Field | What it does |
|---|---|
| Name, Role, Portrait | Shown in the team slider on Home. Portrait: 4:5, at least 1000px wide |
| Show on Home | On: in the slider. Off: only used as the author of insights |
| Order | Position in the slider |
| LinkedIn | Stored for later, not shown on the site yet |

### Clients

The one place for client logos. Testimonials take their logo and company name from here.

| Field | What it does |
|---|---|
| Name | Company name, also the alt text of the logo |
| Logo | SVG, white version, trimmed to the edges of the logo |
| Show in logo bar | On: in the logo bars on Home and Contact. Off: only used for testimonials |
| Logo bar row | Home only: Fund (top row) or Portfolio company (bottom row) |
| Order | Position in the logo bar |

A logo that is switched on without a Logo bar row shows on Contact but not on Home.

### Testimonials

| Field | What it does |
|---|---|
| Name, Role, Photo | The person quoted. Photo: square, at least 200px, optional |
| Client | The company, from Clients. Add the client there first |
| Headline | Two to four words on the closed card |
| Quote | One paragraph without quote marks. Bold words are highlighted |
| Order | Position in the slider |

## Building a new page

1. Pages > new page, and choose the template **Default page**. The navigation, footer and page structure are already in place.
2. Add a **Section Frame** inside `main-wrapper`. Every section starts from this component: it brings the lines, the side padding and the spacing above and below.
3. Place components inside the Section Frame, for example a Section Header and cards, or the Contact Form.
4. Set the SEO title, description and Open Graph image in the page settings.
5. Publish to staging and check it on desktop and mobile.

To reuse a section from another page, copy its whole Section Frame. This matters most for sections with their own animation (Services, Testimonials, How we work, Team): the scripts look for the full structure, so do not take these sections apart.

## Components

| Component | Use |
|---|---|
| **Sections** | |
| Section Frame | Base of every section. Variants: Base and Dark |
| Section / Page Header | Page header with text only (Insights, Privacy) |
| Section / Page Hero | Page header with button and image (Careers) |
| Home hero, Services, Testimonials | The fixed sections on Home |
| Logobar | Single logo bar (Contact) |
| **Content** | |
| Section Header | Eyebrow, title, paragraph and button above a section |
| Heading, Paragraph, Button Main | Text and buttons, each with size or style variants |
| Contact Form | Form with booking link and email address |
| Accordion | Title, short text and expandable content |
| Video | Video inside an article |
| **Cards** | |
| Card / CTA | Lime call to action with the dither wave |
| Card / Metric | Result with a number |
| Card / Step | Numbered step. Variant Accent is the lime card |
| Card / Number Row | Numbered row (How we work) |
| Card / Icon Row | Large icon with title and text (Careers) |
| Card / Info | Icon with title and text (Contact) |
| Card / Portrait, Card / Testimonial, Card / Tile, Card / Sticky Step | Used inside the Home sections |
| **Building parts** | |
| Icon Tile | Dotted square that holds an icon |
| Frame Corners | Corner marks on a frame |
| Nav, Nav Minimal, Footer | Navigation and footer. Nav Minimal is for the 404 |
| Spacer top, Spacer bottom | Section spacing, set through the section's padding properties |
| Global Custom Code | Site-wide CSS that Webflow cannot do natively. Must be on every page |

## Design system

Colours, typography and spacing are Webflow variables. Change the variable and the whole site follows.

| Collection | Holds |
|---|---|
| Swatches | The raw colour palette |
| Theme | Colours by role (text, container, border, buttons). Has a Dark mode, used by dark sections and the footer |
| Typography | Fonts, sizes, weights and line heights, per breakpoint |
| Layout | Section spacing, page padding, line widths and radius, per breakpoint |

Use Theme colours on elements, not swatches, so dark sections keep working.

## Publishing and backups

- **Publish to staging first:** Publish > select only the `webflow.io` address. Check the page, then publish to the live domain.
- **A change is online only after publishing.** This also goes for CMS items, compressed images and custom code.
- **Publishing sends all pending changes online,** including those of colleagues.
- **Backups:** Webflow makes them automatically. Make one yourself before a larger change: Site settings > Backups. Restoring takes the whole site back to that moment.

## Contact form

The form on Home and Contact is one component. Submissions are stored under Site settings > Forms, where you also set the email address that receives the notifications. Send a test after changing it.

The "Schedule a call" link next to the form can be edited inside the Contact Form component.

## Analytics

The site uses Umami, without cookies, so there is no cookie banner.

- The code sits in Site settings > Custom code > Head, under ANALYTICS.
- It counts on `artifer.partners` only, never on staging.
- The event `schedule-intro-click` counts clicks on buttons that link to Contact.

A new tool usually goes in the same Head field: paste its code below the existing code and publish. Tools that place tracking cookies need consent first, so they would bring a cookie banner with them.

## SEO

| What | Where |
|---|---|
| Title, description and share image of a page | Page settings |
| Title and description of an insight | Meta title and Meta description in the CMS item |
| Share image of an insight | Its Thumbnail |
| Redirects | Site settings > Publishing > 301 redirects |

## Custom code

| What | Where |
|---|---|
| All animations and interactions | This repo, loaded by two lines in Site settings > Custom code > Footer |
| Libraries, page transitions, analytics | Site settings > Custom code > Head |
| CSS that Webflow cannot do natively | Component Global Custom Code, plus a small embed in some Home sections |
| Check that decides if the intro plays | Home > Page settings > Custom code > Head |

- Do not remove `data-` attributes from elements: the scripts use them to find their elements.
- Webflow Interactions are not used. All animation is GSAP code in this repo.
- The intro on Home plays once per session. Add `?loader` to the URL to see it again, or `?noloader` to skip it.
- A push to this repo changes nothing on the site until the commit hash in the two footer lines is replaced and the site is published. Steps: [README.md](README.md#shipping-a-change).

## Going live on artifer.partners

1. Activate the site plan and connect the domain (Site settings > Publishing).
2. Check the CMS: only final items are published (a slug that starts with `placeholder-` is a test item).
3. Check the videos inside the "Python in PE" articles: their links have to point to Bunny. Links to `artifer.partners/media/` stop working once the domain points to Webflow.
4. Add the redirects: `/team` to `/`, and `/vacancies/senior-associate` to `/careers`.
5. Set the notification address of the form and send a test.
6. Set the global canonical URL to the live domain and make sure the sitemap is on (Site settings > SEO).
7. Publish to the live domain, click through every page and check that visits arrive in Umami.
