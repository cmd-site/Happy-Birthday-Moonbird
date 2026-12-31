// ✏️ CHANGE ONLY THIS FILE to make the website yours.
const CONFIG = {
  herName: "Hashu apa",
  yourName: "Yours always, Siyam",
  birthdayDate: "January 1st · many many happy returns of the day ✨",
  calendarYear: 2007,            // her birth year → the calendar shows January 2007

  // Lines that type themselves under the title
  typedLines: [
    "A year older, yet still the same old vondo, jhograitta Hashu apa I've known since the very first day we met.",
    "only growing crazier, more charming and more lovable with time.",
    "Honestly, life would be so much less fun, colourful and memorable without your endless drama and random paradayok moodswings.❤️"
  ],

  candleCount: 5,

  // ---------- OPENING (after the gift is tapped) ----------
  // Your photo gets "woven" by little cupids, then your name is written under it.
  // Works best with a photo on a plain / single-colour background.
  introPhoto: "photos/me.jpg",   // (also tries "me.jpeg" next to index.html)
  introText: "",                  // empty → "Happy Birthday <herName>"
  introHold: 4,                   // seconds the finished portrait stays before the page fades in

  // ---------- PHOTOS ----------
  // Put your pictures in the "photos" folder, then write the names here.
  // They run across the page like a roll of camera film.
  // Example: { src: "photos/1.jpg", caption: "Our first trip" }
  photos: [
    { src: "photos/img1.jpg"},
    { src: "photos/img2.jpeg"},
    { src: "photos/img5.png"},
    { src: "photos/img4.jpg"},
    { src: "photos/img3.jpg"},
    { src: "photos/img6.png"},
    { src: "photos/img7.jpeg"},
    { src: "photos/img8.jpg"},
    { src: "photos/img9.jpg"}
  ],

  // ---------- PAPER-CUT IMAGES ----------
  // Any image you list here is turned into a paper-cut sticker and
  // scattered randomly around the background (like a scrapbook).
  //   src   : the image file (put it in the "photos" folder)
  //   style : "torn"   → a normal photo with a torn white paper edge (default)
  //           "cutout" → for a PNG with a transparent background: a white
  //                      sticker outline is drawn around the shape itself
  //   size  : width in pixels (optional, default 150)
  // Example: { src: "photos/lightstick.png", style: "cutout", size: 130 }
  cutouts: [
    // { src: "photos/lightstick.png", style: "cutout", size: 130 },
    // { src: "photos/us.jpg", style: "torn", size: 160 },
  ],

  // true  → the pictures from "photos" above ALSO appear as torn-paper
  //         stickers in the background. false → film reel only.
  photosAsCutouts: true,

  // Words that appear on torn paper strips in the background
  scrapTexts: [
    "Happy birthday MoonBird",
    "Queen",
    "Bestie",
    "Happiest Birthday",
    "Love you 3000"
  ],

  // Optional: put a song in this folder and write "song.mp3".
  // Leave empty to use the built-in music box "Happy Birthday".
  musicFile: "",

  letterTitle: "Dear MoonBird,",
  letter: `Happy Happy Happiest birthday!

Write your wish here. You can use many lines,
and leave an empty line between paragraphs.

I hope this year gives you everything you quietly wish for.
Thank you for being in my life.`
};
