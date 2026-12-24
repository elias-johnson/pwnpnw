const PROMPT = "[[;;;prompt-user]guest@pnw]:[[;;;prompt-path]~]$ ";
const MESSAGE = "whoarewe";
const LOGO = "PWN PNW";
const LINKS = [
  { text: "about us", href: "/about" },
  { text: "blog", href: "/blog" },
  { text: "members", href: "/members" },
  { text: "projects", href: "/projects" },
];

const GLYPHS = {
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  N: ["10001", "10001", "11001", "10101", "10011", "10001", "10001"],
};
const GLYPH_WIDTH = 5;
const SPACE_WIDTH = 3;
const CURSOR_WIDTH = 3;
const GAP = 1;
const TERMINAL_CURSOR_CHARS = 1;
const seen = sessionStorage.getItem("introPlayed");
sessionStorage.setItem("introPlayed", "1");

// Skip delay if the animation has already played
const wait = (ms) => (seen ? undefined : term.delay(ms));
const SLIDE_MS = seen ? 0 : 500;

const slots = [];
let x = 0;
for (const ch of LOGO) {
  const width = GLYPHS[ch] ? GLYPH_WIDTH : SPACE_WIDTH;
  slots.push({ ch, x, width });
  x += width + GAP;
}
const wordWidth = x - GAP;
const cursorRest = { x: wordWidth + GAP, width: CURSOR_WIDTH };

const lineChars =
  $.terminal.strip(PROMPT).length + MESSAGE.length + TERMINAL_CURSOR_CHARS;
document.body.style.setProperty("--line-chars", lineChars);
document.body.style.setProperty(
  "--logo-span",
  wordWidth + 2 * (GAP + CURSOR_WIDTH),
);
document.body.style.setProperty("--slide-duration", `${SLIDE_MS}ms`);

// Create SVGs for Glyphs
const glyphPath = ({ ch, x }) =>
  (GLYPHS[ch] || [])
    .flatMap((row, y) =>
      [...row].map((bit, dx) => (bit === "1" ? `M${x + dx} ${y}h1v1h-1z` : "")),
    )
    .join("");

const typeLogo = async () => {
  let word = 0;
  const paths = [...LOGO].map((ch, i) => {
    if (ch === " ") word++;
    return `<path class="word-${word}" d="${glyphPath(slots[i])}" visibility="hidden"/>`;
  });
  const logo = document.createElement("div");
  logo.className = "logo";
  logo.innerHTML = `<svg viewBox="0 0 ${wordWidth} 7" style="width: calc(${wordWidth} * var(--logo-square))">
    ${paths.join("")}<rect class="logo-cursor" y="0" height="7"/></svg>`;
  document.querySelector(".terminal-wrapper").append(logo);

  const letters = logo.querySelectorAll("path");
  const cursor = logo.querySelector(".logo-cursor");
  const moveCursor = ({ x, width }) => {
    cursor.setAttribute("x", x);
    cursor.setAttribute("width", width);
  };
  for (const [i, slot] of slots.entries()) {
    moveCursor(slot);
    await wait(150);
    letters[i].removeAttribute("visibility");
  }
  moveCursor(cursorRest);
  return logo;
};

const typeLinks = async (logo) => {
  const nav = document.createElement("nav");
  nav.className = "links";
  nav.innerHTML = LINKS.map(
    ({ text, href }) =>
      `<a href="${href}">${[...text].map((ch) => `<span>${ch}</span>`).join("")}</a>`,
  ).join("");
  logo.append(nav);

  await wait(350);
  for (const ch of nav.querySelectorAll("span")) {
    ch.style.visibility = "visible";
    await wait(25);
  }
};

const animate = () => {
  term.animation(async function () {
    term.set_prompt(PROMPT);
    await wait(1000);
    seen ? term.insert(MESSAGE) : await term.typing("insert", 125, MESSAGE);
    await wait(600);
    document.body.classList.add("slide-up");
    term.freeze(true);
    await wait(SLIDE_MS);
    await typeLinks(await typeLogo());
  });
};

const term = $("body").terminal(animate, {
  prompt: PROMPT,
  greetings: false,
});

animate();
