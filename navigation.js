// Swap page content while keeping the player and the active background mounted.
const albumPage = new URL("index.html", location.href);
let currentPage = pageKey(location);
const pages = new Map([
  [currentPage, { main: document.getElementById("main"), title: document.title }],
]);
const pageNames = new Set(["video.html", "merch.html", "artist.html"]);
const navLinks = [...document.querySelectorAll(".masthead-nav a")];
const statusMessage = document.getElementById("status");
let navigationId = 0;
navLinks[0].href = albumPage.href + "#tracks";

function pageKey(url) {
  return url.pathname === new URL("./", albumPage).pathname ? albumPage.pathname : url.pathname;
}

async function navigate(url, push) {
  const id = ++navigationId;
  const key = pageKey(url);
  try {
    if (!pages.has(key)) {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Page unavailable");
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      const main = page.getElementById("main");
      if (!main) throw new Error("Page content missing");
      pages.set(key, {
        main,
        title: page.title,
        sky: key === albumPage.pathname ? page.querySelector(".sky") : null,
      });
    }
    if (id !== navigationId) return;

    const page = pages.get(key);
    if (key !== currentPage) document.getElementById("main").replaceWith(page.main);
    if (page.sky && page.sky !== document.querySelector(".sky")) {
      document.querySelector(".sky").replaceWith(page.sky);
    }
    currentPage = key;
    mountTracklist();
    renderPlayback();
    document.title = page.title;
    navLinks.forEach(link => {
      if (pageKey(new URL(link.href)) === key) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    if (push && location.href !== url.href) history.pushState(null, "", url);
    const target = document.getElementById(url.hash.slice(1));
    if (target) target.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: "instant" });
    page.main.tabIndex = -1;
    page.main.focus({ preventScroll: true });
  } catch {
    if (id !== navigationId) return;
    statusMessage.textContent = "That page couldn’t load. Try the link again.";
    statusMessage.hidden = false;
  }
}

if (location.protocol === "https:" || location.protocol === "http:") {
  document.addEventListener("click", event => {
    const link = event.target.closest("a[href]");
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey ||
        event.ctrlKey || event.shiftKey || event.altKey || link.target || link.hasAttribute("download")) return;

    const url = new URL(link.href);
    const key = pageKey(url);
    const name = key.slice(key.lastIndexOf("/") + 1);
    if (url.origin !== location.origin || !key.startsWith(new URL("./", albumPage).pathname) ||
        (key !== albumPage.pathname && !pageNames.has(name))) return;
    // Let ordinary anchors such as the skip link stay native.
    if (link.getAttribute("href").startsWith("#")) return;

    event.preventDefault();
    navigate(url, true);
  });
  window.addEventListener("popstate", () => navigate(new URL(location.href), false));
}

const backgroundButton = document.getElementById("background-view");
const exitButton = document.getElementById("exit-background");

function closeBackground() {
  document.body.classList.remove("background-only");
  exitButton.hidden = true;
  backgroundButton.focus({ preventScroll: true });
}

backgroundButton.addEventListener("click", () => {
  document.body.classList.add("background-only");
  exitButton.hidden = false;
  exitButton.focus({ preventScroll: true });
});

exitButton.addEventListener("click", closeBackground);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !exitButton.hidden) closeBackground();
});
