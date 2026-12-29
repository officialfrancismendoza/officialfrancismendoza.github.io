# Analytics

How visits are measured, how to connect the Google accounts, and how to read the results.

- [Switch it on](#switch-it-on)
- [What is recorded](#what-is-recorded)
- [Campaign links](#campaign-links)
- [Search engines](#search-engines)
- [Reports](#reports)
- [Privacy](#privacy)
- [Check that it works](#check-that-it-works)

## Switch it on

Everything is configured in `site.config.json`. The three values are public identifiers that appear in the page source. Never put a password, API secret or service-account key there.

| Field | Where it comes from |
|---|---|
| `ga4MeasurementId` | Google Analytics, starts with `G-` |
| `googleSiteVerification` | Search Console, the `content` value of its HTML tag |
| `bingSiteVerification` | Bing Webmaster Tools, the `content` value of its meta tag (optional) |

While `ga4MeasurementId` is empty, no analytics script or consent panel is on the site.

### Google Analytics, step by step

1. At [analytics.google.com](https://analytics.google.com), create an account and a GA4 property. Set the **time zone** now: reports by hour use it.
2. Add a **Web** data stream for `https://officialfrancismendoza.github.io`.
3. **Turn Enhanced measurement off** for that stream. This matters: the site sends its own pageviews, scroll depths and link clicks. Left on, Google adds `scroll` and `click` events for the same actions, and may count a second pageview when a filter changes the address.
4. Put the measurement ID in `site.config.json`, commit and push.
5. In **Admin → Data collection and modification → Data retention**, choose 14 months. The default is 2, which limits Explorations.
6. In **Admin → Data collection**, leave Google signals off. Do not link Google Ads.
7. Register the custom dimensions below. They only fill from the day they are registered.
8. Mark the key events below.

### Custom dimensions

**Admin → Data display → Custom definitions → Create custom dimension**, scope **Event**, once for each:

`content_id`, `content_title`, `content_category`, `source_page`, `destination_domain`, `link_type`, `link_label`, `percent_scrolled`, `seal_state`

### Key events

Mark an event in **Admin → Data display → Events** with the star (it appears there after it has been received once).

| Event | Why it matters |
|---|---|
| `contact_click` | Someone started an email to you |
| `cv_download` | Someone opened the dialog to print or save your CV |
| `official_evidence_click` | Someone checked independent proof of an accomplishment |
| `video_demo_click` | Someone went to watch a demo |
| `article_engaged` | Someone actually read an article |

`project_click`, `research_publication_click` and `signal_click` also fire for links within the site, so they are better as ordinary events. To count only visits to the paper or repository itself, create an event in the same screen, for example `publication_opened`, where `event_name` equals `research_publication_click` and `link_type` equals `external`, and mark that one.

## What is recorded

Nothing is recorded until a visitor accepts. After that, each page sends one `page_view` with its canonical address and title. Google adds sessions, engagement time, device and approximate location itself.

| Event | When | Notable parameters |
|---|---|---|
| `article_view` | An article opens | |
| `article_scroll_depth` | 25, 50, 75 and 90% of the article passed, once each | `percent_scrolled` |
| `article_engaged` | 30 seconds in view **and** half the article passed | `engaged_seconds`, `percent_scrolled` |
| `navigation_click` | Menu, filter, article-list and other links with no event of their own | `link_type`: `primary_nav`, `filter`, `article`, `internal`, `external` |
| `project_click` | A work without a venue | `link_type`: `internal`, `external` |
| `research_publication_click` | A work with a `venue` | `link_type`: `internal`, `external` |
| `signal_click` | A signal, or its paper, code or recording | `link_type`: `internal`, `artifact` |
| `official_evidence_click` | A signal's `verification` link, or an official project entry | `destination_domain` |
| `media_click` | A video or press card | `link_type`: `video`, `project_entry`, `article` |
| `video_demo_click` | "Watch demo" | |
| `social_profile_click` | A profile link; `content_id` is its site, such as `linkedin.com` | |
| `contact_click` | The email link. The address is not sent | |
| `cv_download` | The CV's print dialog opens, once per view | |
| `reseal_toggle` | Reseal or Decrypt | `seal_state`: `sealed`, `restored` |

One click sends one event. Parameters shared by most events:

| Parameter | Meaning |
|---|---|
| `content_id` | Permanent identifier. **Group reports by this**, since titles can change |
| `content_title` | Title at the time |
| `content_category` | Article topic, signal category or work type |
| `source_page` | Page where it happened |
| `destination_domain` | Site a link leads to; absent for links within the site |
| `link_type`, `link_label` | Kind of link; the label on it |

`content_id` is the `id` in `signals.js` and `works.js`, an article's file name, and for media the YouTube ID or web address. To keep history when a media address changes, give the entry an `id` first, set to its old value. New entries are measured without further work.

`cv_download` cannot tell whether the file was saved: browsers do not say.

## Campaign links

Referrers are often missing (apps, email, PDFs), so tag links you share. Lowercase, hyphens, no spaces, and never a person's name or email address.

| Parameter | Meaning | Rule |
|---|---|---|
| `utm_source` | Where the link is | The site or list: `linkedin`, `github`, `x` |
| `utm_medium` | Kind of place | Only the values below, which Google's channels recognize |
| `utm_campaign` | Why you shared it | `<topic>-<yyyy-mm>`, or `profile` for permanent links |
| `utm_content` | Which link, if several | `post`, `comment`, `bio`, `readme`, `slide-qr` |

| Channel | source | medium | Example |
|---|---|---|---|
| LinkedIn post | `linkedin` | `social` | `https://officialfrancismendoza.github.io/writing/2026-12-29-life-optimization/?utm_source=linkedin&utm_medium=social&utm_campaign=life-optimization-2026-12&utm_content=post` |
| LinkedIn profile | `linkedin` | `social` | `https://officialfrancismendoza.github.io/?utm_source=linkedin&utm_medium=social&utm_campaign=profile&utm_content=bio` |
| X | `x` | `social` | `https://officialfrancismendoza.github.io/works/?utm_source=x&utm_medium=social&utm_campaign=garrison-2027-01&utm_content=post#work-garrison` |
| GitHub | `github` | `referral` | `https://officialfrancismendoza.github.io/?utm_source=github&utm_medium=referral&utm_campaign=profile&utm_content=readme` |
| YouTube description | `youtube` | `video` | `https://officialfrancismendoza.github.io/media/?utm_source=youtube&utm_medium=video&utm_campaign=openssl-talk-2026&utm_content=description` |
| Email signature | `email-signature` | `email` | `https://officialfrancismendoza.github.io/?utm_source=email-signature&utm_medium=email&utm_campaign=profile` |
| Résumé PDF | `resume` | `referral` | `https://officialfrancismendoza.github.io/cv/?utm_source=resume&utm_medium=referral&utm_campaign=job-search-2027` |
| Conference slides | `openssl-conference` | `referral` | `https://officialfrancismendoza.github.io/signals/?utm_source=openssl-conference&utm_medium=referral&utm_campaign=talk-2026&utm_content=slide-qr#signal-openssl-2026-talk` |

- Put the parameters before any `#`.
- Never tag links inside the site: that starts a false new source.
- Older `#/...` addresses keep these four parameters when they redirect. Other parameters are not reported.
- Once a visitor has answered the consent question, the parameters are removed from the address bar so a copied link is clean. Canonical addresses never contain them.

### AI assistants

GA4's default channels include **AI Assistant** for visits it can recognize from services such as ChatGPT, Gemini and Copilot. For a list you control, open **Admin → Data display → Channel groups**, create a group, and add a channel above Referral where **Source** matches regex:

    ^(www\.)?(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$

Many AI apps send no referrer. Those visits appear as Direct and should stay there: treat AI figures as a minimum. Google counts clicks from its AI Overviews as Organic Search. Crawlers that read pages without running scripts do not appear at all.

## Search engines

`sitemap.xml` and `robots.txt` are generated on every build and allow indexing.

### Google Search Console

1. At [search.google.com/search-console](https://search.google.com/search-console), add a **URL prefix** property: `https://officialfrancismendoza.github.io/`. The Domain type needs DNS access that `github.io` does not give you.
2. Choose **HTML tag**, copy only the `content` value into `googleSiteVerification`, push, wait for the deployment, then press **Verify**. Keep the value in place: Google checks it again.
3. Under **Sitemaps**, submit `sitemap.xml`.
4. Connect it to Analytics: **Admin → Product links → Search Console links → Link**. You need the Editor role in Analytics and to be a verified owner in Search Console. Then publish the Search Console collection under **Reports → Library**. Data takes about 48 hours.

### Bing Webmaster Tools (optional)

At [bing.com/webmasters](https://www.bing.com/webmasters), import the site from Search Console, or paste the `content` value of its `msvalidate.01` tag into `bingSiteVerification`.

## Reports

Allow a day or two for data. Google may hide rows when very few people are involved.

### In GA4

Built-in reports answer the basics: **Acquisition → Traffic acquisition** (channels, sources, campaigns), **Engagement → Pages and screens**, **User attributes** (country, city) and **Tech** (device).

For the rest, create one Exploration with a tab for each row:

| Tab | Technique | Rows | Values | Filter |
|---|---|---|---|---|
| Visitors | Line chart | Day, week or month | Active users, Sessions | |
| When people visit | Free form | Hour; columns: Day of week | Sessions | |
| Where they are | Free form | Country, City | Active users | |
| Articles | Free form | `content_id`, `content_title` | Event count, Total users | Event name = `article_view` |
| Reading depth | Free form | `content_id`; columns: `percent_scrolled` | Total users | Event name = `article_scroll_depth` |
| Really read | Free form | `content_id` | Total users | Event name = `article_engaged` |
| Accomplishments | Free form | `content_id`, Event name | Event count | Event name matches `signal_click\|official_evidence_click` |
| Projects, papers, videos | Free form | `content_id`, `destination_domain` | Event count | Event name matches `project_click\|research_publication_click\|media_click\|video_demo_click`; `destination_domain` is not `(not set)` |
| CV and contact | Free form | Event name; columns: Session source / medium | Event count | Event name matches `cv_download\|contact_click` |
| Campaigns | Free form | Session campaign, Session source / medium | Sessions, Engagement rate, Key events | |

**Read-through rate** is users with `article_engaged` divided by users with `article_view`. It compares articles better than raw views.

### In Looker Studio

Use this for one page to keep open. At [lookerstudio.google.com](https://lookerstudio.google.com), create a report, add the **Google Analytics** connector and pick the property.

1. Scorecards: Active users, Sessions, Engagement rate, Key events, each compared with the previous period.
2. Time series: Active users by date. Turn on drill-down to switch between day, week and month.
3. Bar chart: Sessions by Session default channel group.
4. Map: Active users by Country.
5. Heatmap table: Day of week by Hour, Sessions.
6. Tables: the Articles, Accomplishments, CV and contact, and Campaigns rows above, with the same filters.
7. Add a date range control. Add the **Search Console** connector for search queries.

## Privacy

- Google's script is not requested until the visitor accepts. Declining, ignoring the question, Global Privacy Control and Do Not Track all mean nothing is sent.
- The question is shown everywhere, not only where the law requires it, because finding out where a visitor is would itself need a lookup.
- Advertising storage, ad personalization and Google signals are off in the code.
- Addresses are reported without their query, apart from the four campaign parameters. Values containing `@` are dropped.
- The policy is the Privacy section of `index.html`. **Update it if you change what is collected.** It is a plain description, not legal advice.

The cost is that reported visits are lower than actual ones. Compare trends and proportions rather than totals. Search Console is not affected by consent.

## Check that it works

Analytics runs only on `officialfrancismendoza.github.io`, never on localhost or a copy.

1. Open the live site, press **Analytics settings** at the bottom and accept. Privacy signals and ad blockers must be off in that browser.
2. Open [tagassistant.google.com](https://tagassistant.google.com), enter the site address and browse. Or add `?ga_debug` to one page's address.
3. In Analytics, open **Admin → Data display → DebugView**. Expect one `page_view` for each page, and one event for each click.

To leave out your own visits, decline in your own browsers.

To build locally with a test ID without editing the file: `GA4_MEASUREMENT_ID=G-TEST000000 node scripts/build-blog.mjs`.
