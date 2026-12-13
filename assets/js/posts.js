/* ------------------------------------------------------------------
   Your blog posts live here. Newest first.
   To add a post: copy one object, change the fields, done.
   `body` is HTML, so you can use <p>, <h3>, <blockquote>, <code>, <img> etc.
------------------------------------------------------------------- */
window.POSTS = [
  {
    id: "somewhere-between-code-and-dreams",
    title: "Somewhere Between Code, Dreams and Reality",
    date: "2026-12-13",
    tag: "life",
    tags: ["Personal", "Journey", "Dreams"],
    cover: "assets/img/reze-scene.jpg",
    excerpt: "Class 12, NEET books, half-built code, manga ideas and a dream that points all the way to Russia. Hi, I'm Aawshrit.",
    body: `
      <h3>A little introduction</h3>
      <p>Hi, I'm Aawshrit.</p>
      <p>I'm in Class 12, preparing for NEET, and if I'm honest, that one sentence takes up a lot of my life right now. It's a strange stage to be in. Exams, career decisions, the things I love and the things I want to become have all arrived at the same time, and they're all asking for attention.</p>
      <p>So I wanted a small corner where I could be more than a roll number or a mock test score. This is it. Think of it as page one of a diary I've decided to leave open.</p>

      <h3>The journey so far</h3>
      <p>It started at Xavier Child Development Center, through Nursery, Junior KG and Senior KG. Then came St. Xavier High School in Ratan Nagar, where I stayed from the 1st standard to the 10th. Ten years is a long chapter. You walk in very small and walk out with opinions.</p>
      <p>For 11th and 12th I moved to St. Francis D'Assisi College in Bor West, and that's the chapter I'm still inside. I don't think any one of these places made me who I am on its own. Each added something, and I'm still finding out what.</p>

      <h3>Beyond the classroom</h3>
      <p>Outside my syllabus, I like to code. I enjoy understanding how software actually works, and I enjoy it even more when I build something myself. There's a particular kind of quiet happiness when a thing that refused to run finally does.</p>
      <p>AI pulls me in too. It's changing the world while we're still in the middle of growing up in it. I like exploring what it can do, and wondering what it will be able to do next.</p>
      <p>And yes, I'm an otaku. No point being subtle about it (look around this website). Anime and manga aren't just how I pass time. They're where a lot of my ideas begin.</p>

      <h3>A mind that likes to create</h3>
      <p>Some days I want logic. I want code, where something either works or it doesn't, and there's a reason for both.</p>
      <p>Other days I want the opposite. I want to write manga-style stories, make up characters, build worlds with their own rules and see what happens when I drop someone into them.</p>
      <p>People sometimes treat these as two different kinds of person. To me they feel closely related. A program and a story both start with nothing, and both slowly become something because you kept asking, "Okay, but what happens next?"</p>
      <p>I'm not an expert at either. I just really like making things.</p>

      <h3>A dream across borders</h3>
      <p>Here is the big one.</p>
      <p>I want to study MBBS in Russia, at Far Eastern Federal University, FEFU, out in Vladivostok. I haven't got in yet and I haven't gone anywhere. For now it's a dream with a name and a place on the map, and a lot of work standing between me and it.</p>
      <p>It excites me. A new country, a new language around me, a university far from everything familiar, and medicine, which I want to learn properly. Some nights that sounds like the start of an adventure.</p>
      <p>It also scares me a bit, and I think it should. Leaving home isn't a small thing. I'd have to adjust to the cold, the food, the culture and the distance, and figure out how to manage on days when I just want to be back in India. Medicine itself is demanding wherever you study it. It asks for patience, long hours and the will to open the book again after a bad day.</p>
      <p>I want to try anyway. And the road there starts at my own desk, with NEET. So that's where I am.</p>

      <h3>Still becoming</h3>
      <p>I don't have everything figured out. I'm young, I change my mind about small things, and the big things can feel very big. I'm a student, an aspiring programmer, someone who makes up stories, and hopefully, one day, a doctor. I don't think I have to shrink any of those to make room for the others.</p>
      <p>Maybe a few years from now I'll read this from a room in Russia and smile at how nervous I sounded. Maybe the story will take a turn I can't see yet. Either way, I'd like to remember that this is where I was when I started writing it down.</p>
      <p>For now, I have a chapter to revise. The other kind.</p>`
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
  }
];
