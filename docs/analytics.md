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

The measurement ID is set (`G-89113V3RCC`, stream `16655381817`). Emptying it removes the analytics script and consent panel from the site.

The site loads Google's tag (`gtag.js`) directly. **Do not also add the Google Tag Manager container** (`GTM-WKV4G384`) to the pages, and give it no GA4 tag that fires on this site: every visit would be counted twice, and its tags would not wait for consent.

### Google Analytics settings

1. **Turn Enhanced measurement off.** Go to **Admin → Data collection and modification → Data streams**, open the web stream and switch **Enhanced measurement** to off. The site sends its own pageviews, scroll depths and link clicks. Left on, Google adds `scroll` and `click` events for the same actions and counts an extra `page_view` whenever a filter or the address bar changes.
2. The stream's address should be `https://officialfrancismendoza.com`.
3. In **Admin → Property → Property details**, check the **time zone**: reports by hour use it.
4. In **Admin → Data collection and modification → Data retention**, choose 14 months. The default is 2, which limits Explorations.
5. In **Admin → Data collection and modification → Data collection**, leave Google signals off and do not link Google Ads. Under **User-provided data collection** on the same screen, leave the feature off, including automatic detection. The stream's Google tag has been seen with automatic detection of email addresses, phone numbers and postal addresses switched on, which this site's privacy page does not allow for. Also check **Data streams → the web stream → Configure tag settings**, and switch off any option that includes user-provided data.
6. Register the custom dimensions below. They only fill from the day they are registered.
7. Mark the key events below.

### Custom dimensions

**Admin → Data display → Custom definitions → Create custom dimension**. Set **Scope** to **Event**, and type the event parameter exactly; using it as the dimension name too keeps things simple. Once for each:

| Event parameter | Holds |
|---|---|
| `content_id` | Permanent identifier |
| `content_title` | Title at the time |
| `content_category` | Topic, signal category or work type |
| `content_type` | `article`, `section`, `error` |
| `source_page` | Page where it happened |
| `destination_domain` | Site a link leads to |
| `link_type` | Kind of link |
| `link_label` | Label on the link |
| `percent_scrolled` | 25, 50, 75, 90 |
| `seal_state` | `sealed`, `restored` |

Optionally, on the **Custom metrics** tab, add `engaged_seconds` with unit **Seconds**.

### Key events

Go to **Admin → Data display → Events** and switch on the star beside each name below. A name appears there after it has been received once, which can take a day; to mark it sooner, use **Admin → Data display → Key events → New key event** and type the name.

| Event | Why it matters |
|---|---|
| `contact_click` | Someone started an email to you |
| `cv_print_requested` | Someone opened the dialog to print or save your CV |
| `official_evidence_click` | Someone checked independent proof of an accomplishment |
| `video_demo_click` | Someone went to watch a demo |
| `article_engaged` | Someone actually read an article |

`project_click`, `research_publication_click` and `signal_click` also fire for links within the site, so they are better as ordinary events. To count only visits to the paper or repository itself, use **Admin → Data display → Events → Create event**, name it `publication_opened`, match `event_name` equals `research_publication_click` and `link_type` equals `external`, and mark that one.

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
| `cv_print_requested` | The CV's print dialog opens, once per view | |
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

`cv_print_requested` cannot tell whether the file was saved: browsers do not say.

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
| LinkedIn post | `linkedin` | `social` | `https://officialfrancismendoza.com/writing/2026-12-29-life-optimization/?utm_source=linkedin&utm_medium=social&utm_campaign=life-optimization-2026-12&utm_content=post` |
| LinkedIn profile | `linkedin` | `social` | `https://officialfrancismendoza.com/?utm_source=linkedin&utm_medium=social&utm_campaign=profile&utm_content=bio` |
| X | `x` | `social` | `https://officialfrancismendoza.com/works/?utm_source=x&utm_medium=social&utm_campaign=garrison-2027-01&utm_content=post#work-garrison` |
| GitHub | `github` | `referral` | `https://officialfrancismendoza.com/?utm_source=github&utm_medium=referral&utm_campaign=profile&utm_content=readme` |
| YouTube description | `youtube` | `video` | `https://officialfrancismendoza.com/media/?utm_source=youtube&utm_medium=video&utm_campaign=openssl-talk-2026&utm_content=description` |
| Email signature | `email-signature` | `email` | `https://officialfrancismendoza.com/?utm_source=email-signature&utm_medium=email&utm_campaign=profile` |
| Résumé PDF | `resume` | `referral` | `https://officialfrancismendoza.com/cv/?utm_source=resume&utm_medium=referral&utm_campaign=job-search-2027` |
| Conference slides | `openssl-conference` | `referral` | `https://officialfrancismendoza.com/signals/?utm_source=openssl-conference&utm_medium=referral&utm_campaign=talk-2026&utm_content=slide-qr#signal-openssl-2026-talk` |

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

1. At [search.google.com/search-console](https://search.google.com/search-console), add a **Domain** property: `officialfrancismendoza.com`. It covers `www` and both protocols.
2. Add the TXT record it shows in **Cloudflare → DNS → Records** (type `TXT`, name `@`), then press **Verify**. Keep the record: Google checks it again. `googleSiteVerification` stays empty.
3. Under **Sitemaps**, submit `https://officialfrancismendoza.com/sitemap.xml`.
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
| CV and contact | Free form | Event name; columns: Session source / medium | Event count | Event name matches `cv_print_requested\|contact_click` |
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
- The code applies its settings with `gtag('set')` before the tag starts. With only `gtag('config')`, this property's tag sent an extra pageview carrying the full address and ignored the cookie lifetime. Keep that order.
- Addresses are reported without their query, apart from the four campaign parameters. Values containing `@` are dropped.
- The policy is the Privacy section of `index.html`. **Update it if you change what is collected.** It is a plain description, not legal advice.

The cost is that reported visits are lower than actual ones. Compare trends and proportions rather than totals. Search Console is not affected by consent.

## Check that it works

Analytics runs only on `officialfrancismendoza.com`, never on localhost or a copy. `www.` and the old `github.io` address redirect there.

1. Use a private window in a browser with no ad blocker.
2. In Analytics, open **Admin → Data display → DebugView**.
3. In the private window, open `https://officialfrancismendoza.com/?ga_debug`. A panel appears at the bottom centre. Before you answer, the browser's **Network** tab, filtered on `collect`, is empty.
4. If the panel says your browser sends Global Privacy Control or Do Not Track, turn that setting off or use another browser: nothing is measured while it is on. If it says analytics is already on or off, a choice is saved; press the button you want.
5. Press **Accept**. The Network tab shows a request to `google-analytics.com/g/collect` with `en=page_view` and `ep.debug_mode=true`, and status 204. A 204 only means Google received the request. **DebugView showing the event is the proof that Analytics processed it**; allow a minute, and pick your device in the list at the top left.
6. Debug mode lasts until you close the tab, so you can move between pages. Try these, and expect one event each:

| Do this | Expect |
|---|---|
| Press Reseal | `reseal_toggle` |
| Menu → Works | `page_view`, and `navigation_click` on the page you left |
| A paper link on Works | `research_publication_click` |
| A repository link on Works | `project_click` |
| A signal title; its evidence link | `signal_click`; `official_evidence_click` |
| A video card; **Watch demo** | `media_click`; `video_demo_click` |
| Open an article, scroll to the end, wait 30 seconds | `article_view`, four `article_scroll_depth`, `article_engaged` |
| About → LinkedIn; the email link | `social_profile_click`; `contact_click` |
| CV → print, then cancel | `cv_print_requested` |

Test visits count in ordinary reports too, so keep them few.

Click an event in DebugView to see its parameters. If you see `scroll`, `click` or a second `page_view`, Enhanced measurement is still on. `user_engagement` is Google's own and expected.

To leave out your own visits, decline in your own browsers.

To build locally with a test ID without editing the file: `GA4_MEASUREMENT_ID=G-TEST000000 node scripts/build-blog.mjs`.
