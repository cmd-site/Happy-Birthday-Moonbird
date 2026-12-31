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

Dekhte dekhte aro ek bochor par hoye gelo. Picchi hashu apa theke buri hashu apa hoye jaccho. Ebar ki 20 hoba na? Hishab nei amar! Jaihok, jokhon first kotha hoyechilo tokhon 18 chila, ekhon 20. Er majhe amader friendship er-o 1 year+ hoye gelo. And honestly, it's one of the most precious things that has ever happened in my life. I feel truly blessed to have you as my best friend. Kokhono bhabini ekta random porichoy theke keu ekdin amar jiboner eto important ekta part hoye jabe.
Last year's birthday theke aj porjonto, we've come a long way. Hashu apa-kauya kader theke aj bestie ar bestu! Er majhe je kotobar jhogra, ragaragi hoise tar kono hishab nei. Hoyto onek shomoy overreact kore felsi, rager mathay emon kichu bolechi ja tomake hurt koreche. I'm genuinely sorry for that. But trust me, my intention was never to hurt you. Sometimes words don't come out the way we actually feel. One thing that has never changed is how much I genuinely care about you. Only I know how much you mean to me. I wish you could understand how much I appreciate having you in my life. No matter where life takes us, you'll always be one of the most precious people in my life, and I'll always wish the very best for you. 
Onek kichu likhe felsi. Ekhane code kore lekha onek pain. R likhte parbo na. Tomar moto ekta vondo'r jonno eto kichu type korsi, tar jonno proud feel howa uchit tomar!


Lastly, happy birthday once again, MoonBird! Lots of blessings and love on your special day. Future e tumi jekhanei thako, jevabei thako na keno, doa kori jeno shobshomoy bhalo thako, hashikhushi thako ar tomar shob shopno puron hoy. May Allah bless you with endless happiness, good health and keep that beautiful smile on your face forever. 
And yes, birthday girl, ektu boro hoyecho bole eto mature hoye jaowar dorkar nei. Tomar ei paglamiguloi ami shobcheye beshi miss kori. No matter how old you get, you'll always be that picchi, vondo, jhograitta hashu apa to me. Thanks you for being in my life.
LOVE YOU ALWAYS, BESTIEEE!💖`
};
