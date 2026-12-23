# Spell Pets app icon

Generated with the built-in imagegen tool using `src/assets/cut/pet-dog.png`
and `src/assets/v29/town-spring-en.png` as visual references.

Prompt: Preserve the game's tan-and-white floppy-eared puppy, pink cheeks,
happy mouth and sitting pose. Place it large in the foreground of a simplified
outdoor Pet Town scene: bright blue sky, white pixel clouds, a blue-roof cottage,
pink blossom tree, golden wooden fence and green lawn. Use chunky pixel art,
dark outlines, safe padding, an opaque square background and no text or border.

`spell-pets-source.png` is the original artwork. The 180px Apple touch icon and
16/32/48px ICO plus 32px PNG favicon are derived from it. Icon links live in
`src/firebase/icons.html`, included by the Firebase build into `index.html`
and carried into `ipad.html` by the iPad build.

Seasonal variants are in `seasons/`. `season.js` selects the current icon using
the same solar-term boundaries as Pet Town, based on the device local date.
It refreshes at midnight and when the page becomes visible. Christmas runs December 20 through January 1, inclusive; `?season=spring` (or summer/autumn/winter/xmas) previews a season.
Existing iPad shortcuts may retain the icon captured when they were added.
