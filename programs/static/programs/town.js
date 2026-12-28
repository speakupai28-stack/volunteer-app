// Slides between picking and places, without reloading the whole page.
// If this script doesn't run, the button and links still work.
const pick = document.querySelector("#pick");

if (pick) {
  const slides = document.querySelector("#slides");
  const places = document.querySelector("#places");
  const picker = pick.querySelector(".picker");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let request;
  let timer;
  let sliding;

  function address(show) {
    const query = new URLSearchParams([...new FormData(pick)].filter(([, value]) => value));
    if (show) query.set("show", "places");
    return `${pick.getAttribute("action")}${query.toString() && `?${query}`}`;
  }

  // Gets the matching places. Returns false if a newer tap replaced this one.
  async function load(url) {
    request?.abort();
    request = new AbortController();
    try {
      const reply = await fetch(url, { signal: request.signal });
      if (!reply.ok) throw new Error(reply.status);
      const page = new DOMParser().parseFromString(await reply.text(), "text/html");
      places.replaceChildren(...page.querySelector("#places").childNodes);
      pick.querySelector("button").textContent = page.querySelector("#pick button").textContent;
      return true;
    } catch (error) {
      if (error.name !== "AbortError") location.assign(url);
      return false;
    }
  }

  let current = pick.hidden ? places : pick;

  // Leaves only the current slide on the page.
  function settle() {
    for (const slide of [pick, places]) {
      slide.classList.remove("leaving");
      slide.hidden = slide !== current;
    }
  }

  function slideTo(next) {
    if (next === current) return;
    const old = current;
    settle();
    current = next;
    next.hidden = false;
    scrollTo(0, 0);
    next.querySelector("h1").focus({ preventScroll: true });
    if (calm.matches) return settle();
    const way = next === places ? 1 : -1;
    const timing = { duration: 420, easing: "cubic-bezier(.3, .9, .3, 1)" };
    old.classList.add("leaving");
    next.animate([{ transform: `translateX(${100 * way}%)` }, { transform: "none" }], timing);
    old.animate([{ transform: "none" }, { transform: `translateX(${-100 * way}%)` }], timing);
    clearTimeout(sliding);
    sliding = setTimeout(settle, timing.duration);
  }

  async function changed() {
    clearTimeout(timer);
    history.replaceState(null, "", address());
    await load(address());
  }

  pick.addEventListener("change", (event) => {
    if (event.target.name === "city") {
      picker.querySelector("summary span").textContent = event.target.nextElementSibling.textContent;
    }
    if (event.target.name === "other" && event.target.checked) pick.elements.q.focus();
    if (event.target.name !== "q") changed();
  });
  pick.elements.q.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(changed, 300);
  });

  pick.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearTimeout(timer);
    const url = address(true);
    if (await load(url)) {
      history.pushState(null, "", url);
      slideTo(places);
    }
  });

  // Shows the rest of the places without leaving the page.
  places.addEventListener("click", (event) => {
    const more = event.target.closest(".more a");
    if (!more || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    const waiting = places.querySelectorAll(".card[hidden]");
    waiting.forEach((card) => (card.hidden = false));
    history.replaceState(null, "", more.href);
    more.parentElement.remove();
    waiting[0]?.querySelector("h2 a").focus();
  });

  // Saves a place, or takes it off the list, and updates only that button.
  places.addEventListener("submit", async (event) => {
    const spot = event.target.closest(".save");
    if (!spot) return;
    event.preventDefault();
    const form = event.target;
    if (form.dataset.busy) return;
    form.dataset.busy = "1";
    try {
      const reply = await fetch(form.action, { method: "POST", body: new FormData(form) });
      const page = new DOMParser().parseFromString(await reply.text(), "text/html");
      const fresh = reply.ok && page.getElementById(spot.id);
      if (!fresh) return location.reload();
      spot.replaceChildren(...fresh.childNodes);
      spot.querySelector("button")?.focus();
    } catch {
      form.submit();
    }
  });

  places.addEventListener("click", (event) => {
    if (!event.target.closest(".back a:not([data-house])") || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    history.pushState(null, "", address());
    slideTo(pick);
  });

  addEventListener("popstate", async () => {
    if (!new URLSearchParams(location.search).has("show")) slideTo(pick);
    else if (await load(location.href)) slideTo(places);
  });

  // The city list closes after a tap, a tap outside it, or Escape.
  picker.addEventListener("click", (event) => {
    if (event.detail && event.target.closest(".option")) setTimeout(() => (picker.open = false), 160);
  });
  document.addEventListener("click", (event) => {
    if (!picker.contains(event.target)) picker.open = false;
  });
  picker.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" && event.key !== "Enter") return;
    if (event.key === "Enter" && event.target.tagName === "SUMMARY") return;
    event.preventDefault();
    picker.open = false;
    picker.querySelector("summary").focus();
  });
}

// Sign-up brings along what a student already picked.
document.querySelector("#sign-up")?.addEventListener("click", (event) => {
  if (pick) event.currentTarget.search = new URLSearchParams(new FormData(pick)).toString();
});

// "Show password" boxes.
document.querySelectorAll('.line input[type="password"]').forEach((input) => {
  const label = document.createElement("label");
  const box = document.createElement("input");
  label.className = "show-password";
  box.type = "checkbox";
  box.addEventListener("change", () => (input.type = box.checked ? "text" : "password"));
  label.append(box, "Show password");
  input.after(label);
});
