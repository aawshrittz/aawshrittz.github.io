/* ------------------------------------------------------------------
   Your blog posts live here. Newest first.
   To add a post: copy one object, change the fields, done.
   `body` is HTML, so you can use <p>, <h3>, <blockquote>, <code>, <img> etc.
------------------------------------------------------------------- */
window.POSTS = [
  {
    id: "hello-world",
    title: "Hello, world. Hello, ink.",
    date: "2026-12-13",
    tag: "life",
    cover: "assets/img/reze-scene.jpg",
    excerpt: "The first page of a new sketchbook is always the scariest. So here's a messy one.",
    body: `
      <p>Every blog starts with a post like this one, and I'm not going to pretend mine is different. This is page one.</p>
      <p>I wanted a place on the internet that felt like flipping through a manga volume: big panels, quiet panels, and every so often something loud enough to make you jump.</p>
      <h3>What goes here</h3>
      <p>Code I'm proud of. Code I'm not proud of. Anime I can't stop thinking about. Things I learned the hard way.</p>
      <blockquote>Write like nobody's reading. Publish like everybody is.</blockquote>
      <p>See you in the next chapter.</p>`
  },
  {
    id: "building-this-blog",
    title: "How I built this blog with zero frameworks",
    date: "2026-12-10",
    tag: "code",
    cover: "assets/img/reze-wide.png",
    excerpt: "Plain HTML, CSS and a little JavaScript on GitHub Pages. No build step, no excuses.",
    body: `
      <p>This whole site is three files: <code>index.html</code>, a stylesheet and one script. It's hosted for free on GitHub Pages.</p>
      <h3>The manga look</h3>
      <p>The halftone dots are a single <code>radial-gradient</code> repeated with <code>background-size</code>. The speed lines are a <code>repeating-conic-gradient</code>. Panels are just CSS grid with thick borders and a slight rotation.</p>
      <h3>The animations</h3>
      <p>An <code>IntersectionObserver</code> adds a class when a panel scrolls into view, and CSS <code>clip-path</code> does the ink-wipe reveal. Everything respects <code>prefers-reduced-motion</code>.</p>
      <p>Try clicking anywhere on the page. You'll see.</p>`
  },
  {
    id: "reze-arc",
    title: "Why the Reze arc hits so hard",
    date: "2026-12-04",
    tag: "anime",
    cover: "assets/img/reze-dance.jpg",
    excerpt: "A summer romance that is also a ticking bomb. Some thoughts on tone, pacing and a night at the pool.",
    body: `
      <p>The Reze arc works because it lets you forget, for a while, what kind of story you're in. It slows down. It lets two kids be kids.</p>
      <p>Then the fuse burns down.</p>
      <h3>Quiet panels</h3>
      <p>The best moments are the quiet ones: a café, a classroom at night, rain. The loud parts only land because the quiet parts made you care.</p>
      <blockquote>Contrast is the whole trick. Silence makes the boom louder.</blockquote>`
  },
  {
    id: "night-coding",
    title: "Notes from a 2 a.m. debugging session",
    date: "2026-11-27",
    tag: "code",
    cover: "assets/img/reze-poster.jpg",
    excerpt: "The bug was a missing await. It's always a missing await.",
    body: `
      <p>Three hours. One missing <code>await</code>. I'd like to say I learned something, but mostly I learned to read the stack trace first.</p>
      <h3>My checklist now</h3>
      <p>1. Read the error. All of it.<br>2. Reproduce it smaller.<br>3. Check the async boundaries.<br>4. Go to sleep, then fix it in five minutes in the morning.</p>`
  },
  {
    id: "sketchbook",
    title: "Keeping a sketchbook as a non-artist",
    date: "2026-11-15",
    tag: "life",
    cover: "assets/img/reze-manga.png",
    excerpt: "You don't need to draw well to draw every day.",
    body: `
      <p>I started drawing one panel a day. They're bad. That's fine.</p>
      <p>What changed is how I look at things: framing, light, where your eye goes first. It made me a better writer, and weirdly, a better programmer.</p>`
  }
];
