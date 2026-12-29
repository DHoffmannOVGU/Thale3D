# Before the page goes public

What the page needs around it, depending on who runs it. This is a check of 27 December 2026 and not legal advice; whoever runs the page should have it looked at.

**Names, addresses and mail addresses of private people do not belong in this repository.** It is public, and Git keeps old versions. They go into one file, `imprint-details.js`, that lies next to the published page and that Git ignores:

```js
export default {
  name: 'Name', address: ['Street 1', '12345 Town'], mail: 'mail@example.org',
  host: { name: 'the company that hosts the page', url: 'https://example.org/privacy' }
};
```

With this file the header says "Sources & imprint" in every view, and the panel behind it holds the imprint and a privacy notice (`ehw/site/legal.js`). Without it the page has neither. When you publish the other files, leave this one in place. Whoever takes the page over replaces it, or links their own imprint and notice.

| Who runs it | Imprint | Privacy notice | Also |
|---|---|---|---|
| A private person, for example on GitHub Pages or rented web space | Name and an address where letters can be served; a post box is not enough ([section 18 (1) MStV](https://www.nlm.de/fileadmin/dateien/pdf/leitfaden_impressumspflicht_2024.pdf)). The exception for purely private sites is read very narrowly, so do not count on it. If the texts count as journalistic, also a responsible person | Who is responsible, a contact, which host stores IP addresses and how long, the rights of visitors | A mail address, if the page counts as a service offered on a business basis ([section 5 DDG](https://www.gesetze-im-internet.de/ddg/__5.html)) |
| The town of Thale | The town's own imprint | The town's own notice, with a paragraph on this page | Accessibility rules for public bodies and their declaration; the town's data protection officer looks at the two points below |
| The museum | The imprint of the body that runs the museum | Its own notice | Permission for the works photos is then in its own hands |

## What the page does with data

- It sets no cookies, counts no visitors and loads nothing from other servers. Typefaces are in `ehw/site/fonts/`; do not load them from Google, since a German court found that unlawful without consent (LG München I, 3 O 17493/20). New code must keep it that way, or the text in `ehw/site/legal.js` has to change.
- The browser stores the language, day or night, whether the miniature life is on, and the animals met (`localStorage`).
- All searches run in the browser.

## Two points about people

- **Company map.** Some businesses carry a person's name, and some may be run from a home. Listings that only name a person are left out, possible home businesses get no house number, and there are no telephone numbers. People can object. The privacy notice sends them to the address in `imprint-details.js`; without that file it only works through GitHub.
- **Roof search by address.** It shows a calculated potential for each house, as solar registers of other regions do, and not whether panels are there. Some of those registers let owners object. The host should decide whether to offer that.

## Non-commercial

The works photos and our own work are CC BY-NC-SA 4.0. Free use by the town or the museum fits that. For tickets, advertising or a sale, ask the Hüttenmuseum about the photos and the authors about the rest. Map data and survey data have their own licences, see [CREDITS.md](../CREDITS.md).
