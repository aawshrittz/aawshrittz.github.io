# Aawshrit's Blog

A minimal manga-style blog with a Reze theme. Plain HTML, CSS and JS, no build step.

## Add a post
Edit `assets/js/posts.js`, copy an object to the top of the list and change its fields.

## Preview locally
    python -m http.server 8000

## Credits
Reze and Chainsaw Man © Tatsuki Fujimoto / Shueisha, MAPPA. Fan site, no affiliation.

## Christmas theme
`assets/css/christmas.css` and `assets/js/christmas.js` switch on by themselves from 1 December to 6 January.
To remove it for good, delete both files and their two lines in `index.html`.

## Friends and Music
- Friends: edit `assets/js/friends.data.js` (introductions, links, your own artwork).
- Music: edit `assets/js/music.data.js`.
- Night character: set `NIGHT_IMAGE` at the top of `assets/js/transform.js` to use your own art.
