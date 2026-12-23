# Sheikhify Landing Page

The website of Sheikhify, your personal Sheikh, in the app's night glass look.

## Files

- `index.html` – the landing page: the app's scene (SVG, day and night), a live talk, chat, prayer times and Quran reader, the app's screens, Free and Premium, questions
- `privacy.html` – Privacy Policy (linked from the app's Settings and the stores)
- `terms.html` – Terms of Use (linked from the App Store description)
- `delete-account.html` – how to delete an account (linked from Google Play)
- `style.css` – the shared glass styles; `site.js` – day/night switch, background sounds, Get the app, fade-ins; it loads the live parts below on the home page
- `js/live.js` – the live parts: his greeting, the talk, the chat, the sky and prayer times, Al-Faatiha
- `js/prayer.js` – prayer times by the app's methods (within a minute of AlAdhan's, checked for eight cities); `js/words.js` – the app's own example chats and talk labels in its seven languages, and Al-Faatiha
- `data/cities.tsv` – cities with their time zones, from the app's list (GeoNames, CC BY 4.0)
- `fonts/` – Inter and Amiri Quran, served from here (SIL Open Font License, `OFL.txt`)
- `img/` – logo, store icons, `hero_night.svg`/`hero_day.svg` (the app's home scene as SVG, made by sheikhify's `design/store-screenshots/tools/hero_svg.py`, drawn 3600 wide with the hills carried on to both sides), `court_*.svg` (the same scene without him), `hero.jpg` (the picture shown when the page is shared), `screen_*.jpg` and `day/screen_*.jpg` (the app's screens by night and by day)
- `sound/` – from the app: day and night background sounds, his greeting, the adhan (CC0)

## After a change

Raise the number in `style.css?v=` and `site.js?v=` in all four pages. Visitors then get the new files at once instead of a mix of old and new.

## Contact

Email: halilpamuk24@gmail.com
