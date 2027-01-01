(function () {
  var navbar = document.querySelector(".navbar");
  var toggle = document.getElementById("navToggle");
  var links = document.getElementById("navLinks");

  // Drop-down menus: open on a tap or click (and, on wide screens, when the
  // pointer is over them, in the styles). One is open at a time.
  var groups = Array.from(links.querySelectorAll(".has-menu"));

  function openGroup(group) {
    groups.forEach(function (item) {
      var on = item === group;
      item.classList.toggle("is-open", on);
      item.querySelector(".nav-top").setAttribute("aria-expanded", on ? "true" : "false");
    });
  }

  groups.forEach(function (group) {
    group.querySelector(".nav-top").addEventListener("click", function () {
      openGroup(group.classList.contains("is-open") ? null : group);
    });
    // After a choice, keep the menu shut until the pointer leaves it.
    group.addEventListener("click", function (event) {
      if (event.target.closest(".nav-sub a")) {
        group.classList.add("is-chosen");
        if (document.activeElement) document.activeElement.blur();
      }
    });
    group.addEventListener("mouseleave", function () { group.classList.remove("is-chosen"); });
    // Wide screens only: on a phone, closing here would move the next button
    // away from under the finger.
    group.addEventListener("focusout", function (event) {
      if (!window.matchMedia("(min-width: 1351px)").matches) return;
      if (event.relatedTarget && !group.contains(event.relatedTarget) && group.classList.contains("is-open")) openGroup(null);
    });
  });

  document.addEventListener("click", function (event) {
    if (!event.target.closest(".has-menu")) openGroup(null);
  });

  function closeMenu() {
    openGroup(null);
    links.classList.remove("open");
    toggle.setAttribute("aria-expanded", "false");
  }

  toggle.addEventListener("click", function () {
    var isOpen = links.classList.toggle("open");
    toggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });

  links.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closeMenu();
  });

  function onScroll() {
    navbar.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // "Request the brochure": the brochure isn't a public download. These links
  // open the demo form with "Product brochure" chosen; the team sends it.
  function requestBrochure() {
    var interest = document.getElementById("cf-interest");
    var message = document.getElementById("cf-message");
    if (!interest) return;
    interest.value = "Product brochure";
    if (message && !message.value) {
      message.value = "Please send me the Nextosis Platform product brochure.";
    }
  }

  document.querySelectorAll("[data-request-brochure]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (document.getElementById("cf-interest")) requestBrochure();
    });
  });

  if (/[?&]brochure=1(&|$)/.test(window.location.search)) requestBrochure();

  // Contact form: sent to Nextosis Platform (our own API), where it becomes
  // a sales lead. Sent in the background and the result shown inline;
  // without JavaScript the form posts normally and the API redirects to
  // thank-you.html.
  var form = document.getElementById("contactForm");
  if (form && window.fetch) {
    var status = document.getElementById("formStatus");
    var submit = form.querySelector(".form-submit");
    var consent = form.querySelector('input[name="consent"]');

    // Send Request works only once the consent box is ticked (set here, not
    // in the page, so the form still posts without JavaScript, where the
    // box's own "required" stops it instead).
    var syncSubmit = function () {
      submit.disabled = !consent.checked;
      submit.title = consent.checked ? "" : "Tick the consent box to send your request.";
    };
    consent.addEventListener("change", syncSubmit);
    syncSubmit();

    var showError = function (reason) {
      status.className = "form-status is-error";
      status.textContent = (reason ? reason + " " : "Sorry, your request could not be sent. ") + "You can also email ";
      var mail = document.createElement("a");
      mail.href = "mailto:info@nextosis.com";
      mail.textContent = "info@nextosis.com";
      status.appendChild(mail);
      status.appendChild(document.createTextNode(" or message us on WhatsApp."));
    };

    form.addEventListener("submit", function (event) {
      event.preventDefault();

      // Everything is sent, the spam trap too: the API decides, so a
      // person is never silently turned away.
      var data = {};
      new FormData(form).forEach(function (value, key) {
        data[key] = value;
      });

      submit.disabled = true;
      submit.classList.add("is-sending");
      status.className = "form-status";
      status.textContent = "Sending…";

      fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify(data)
      })
        .then(function (response) {
          if (response.ok) {
            form.reset();
            status.className = "form-status is-success";
            status.textContent = "Thank you. Your request has been sent and our team will be in touch soon.";
            return;
          }

          // Say why: too many tries from this network, or a detail to fix.
          return response
            .json()
            .catch(function () {
              return {};
            })
            .then(function (body) {
              var reason =
                response.status === 429
                  ? "Several requests were sent from your network just now. Please wait 10 minutes and try again."
                  : (body && body.message) || "";
              showError(reason);
            });
        })
        .catch(function () {
          showError("");
        })
        .then(function () {
          // After a successful send the form is cleared, consent included.
          submit.classList.remove("is-sending");
          syncSubmit();
        });
    });
  }

  // Highlight the nav link for the section currently in view (home page only).
  var sectionLinks = Array.prototype.filter.call(
    links.querySelectorAll('a[href^="#"]'),
    function (link) {
      return document.getElementById(link.getAttribute("href").slice(1));
    }
  );

  if (!sectionLinks.length || !("IntersectionObserver" in window)) return;

  var linkById = {};
  sectionLinks.forEach(function (link) {
    linkById[link.getAttribute("href").slice(1)] = link;
  });

  var observer = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        sectionLinks.forEach(function (link) {
          link.classList.remove("is-active");
          link.removeAttribute("aria-current");
        });
        var active = linkById[entry.target.id];
        active.classList.add("is-active");
        active.setAttribute("aria-current", "location");
      });
    },
    { rootMargin: "-45% 0px -50% 0px" }
  );

  Object.keys(linkById).forEach(function (id) {
    observer.observe(document.getElementById(id));
  });
})();

// Print buttons (no inline onclick: the Content-Security-Policy runs only this site's files).
document.querySelectorAll("[data-print]").forEach((button) => button.addEventListener("click", () => window.print()));

// Hero: photo slides that scroll sideways every 6 seconds. The Pause button
// stops them. They wait while the pointer is over the
// words, while a keyboard user is inside, and while the tab is hidden, and
// do not start by themselves for people who prefer reduced motion.
// Arrows, dots, arrow keys and swipe.
(function () {
  const root = document.querySelector("[data-carousel]");
  if (!root) return;
  const track = root.querySelector("[data-track]");
  const slides = Array.from(root.querySelectorAll("[data-slide]"));
  const dots = Array.from(root.querySelectorAll("[data-dot]"));
  const toggle = root.querySelector("[data-toggle]");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let current = -1;
  let timer = null;
  let hovering = false;
  let keyboardInside = false;
  let stopped = reduced;

  function mark(index) {
    if (index === current) return;
    current = index;
    slides.forEach((slide, i) => { slide.inert = i !== current; });
    dots.forEach((dot, i) => {
      dot.classList.toggle("is-active", i === current);
      if (i === current) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  }

  function schedule() {
    if (timer) window.clearTimeout(timer);
    timer = null;
    if (stopped || hovering || keyboardInside || document.hidden) return;
    timer = window.setTimeout(() => go(current + 1), 6000);
  }

  function go(index) {
    const next = (index + slides.length) % slides.length;
    track.scrollTo({ left: next * track.clientWidth, behavior: reduced ? "auto" : "smooth" });
    schedule();
  }

  function showToggle() {
    root.classList.toggle("is-stopped", stopped);
    toggle.setAttribute("aria-label", stopped ? "Play the moving content" : "Pause the moving content");
  }

  track.addEventListener("scroll", () => {
    mark(Math.max(0, Math.min(slides.length - 1, Math.round(track.scrollLeft / track.clientWidth))));
    schedule();
  }, { passive: true });
  window.addEventListener("resize", () => {
    track.scrollTo({ left: current * track.clientWidth, behavior: "auto" });
  });

  root.querySelector("[data-prev]").addEventListener("click", () => go(current - 1));
  root.querySelector("[data-next]").addEventListener("click", () => go(current + 1));
  dots.forEach((dot) => dot.addEventListener("click", () => go(Number(dot.dataset.dot))));
  toggle.addEventListener("click", () => {
    stopped = !stopped;
    showToggle();
    schedule();
  });

  root.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    go(current + (event.key === "ArrowRight" ? 1 : -1));
  });

  root.querySelectorAll(".hs-copy > *").forEach((part) => {
    part.addEventListener("mouseenter", () => { hovering = true; schedule(); });
    part.addEventListener("mouseleave", () => { hovering = false; schedule(); });
  });
  // Only keyboard focus waits (a mouse click leaves focus on the button).
  root.addEventListener("focusin", (event) => {
    keyboardInside = event.target.matches(":focus-visible");
    schedule();
  });
  root.addEventListener("focusout", () => { keyboardInside = false; schedule(); });
  document.addEventListener("visibilitychange", schedule);

  mark(0);
  showToggle();
  schedule();
})();

// Home modules: the circle lights one module at a time, every 4 seconds,
// only while it is on screen. A tap, Previous or Next shows one and stops it.
(function () {
  const root = document.querySelector("[data-modules]");
  if (!root) return;
  const nodes = Array.from(root.querySelectorAll(".mc-node"));
  const panels = Array.from(root.querySelectorAll(".mc-panel"));
  const group = root.querySelector(".mc-lines g");
  const toggle = root.querySelector('[data-mc="0"]');
  const lines = nodes.map((node, i) => {
    const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
    const angle = ((i * 360 / nodes.length - 90) * Math.PI) / 180;
    line.setAttribute("x1", 50);
    line.setAttribute("y1", 50);
    line.setAttribute("x2", 50 + 40 * Math.cos(angle));
    line.setAttribute("y2", 50 + 40 * Math.sin(angle));
    group.append(line);
    return line;
  });
  let current = 0;
  let timer = null;
  let visible = false;
  let stopped = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function show(index) {
    current = (index + nodes.length) % nodes.length;
    [nodes, lines].forEach((list) => list.forEach((item, i) => {
      item.classList.toggle("on", i === current);
      item.classList.toggle("done", i < current);
    }));
    nodes.forEach((node, i) => node.setAttribute("aria-pressed", String(i === current)));
    panels.forEach((panel, i) => panel.classList.toggle("on", i === current));
    root.querySelector("[data-count]").textContent = `${current + 1} of ${nodes.length}`;
  }

  function schedule() {
    window.clearTimeout(timer);
    root.classList.toggle("is-stopped", stopped);
    toggle.setAttribute("aria-label", stopped ? "Play the modules" : "Pause the modules");
    if (stopped || !visible || document.hidden) return;
    timer = window.setTimeout(() => { show(current + 1); schedule(); }, 4000);
  }

  function pick(index) {
    stopped = true;
    show(index);
    schedule();
  }

  nodes.forEach((node, i) => node.addEventListener("click", () => pick(i)));
  root.querySelector('[data-mc="-1"]').addEventListener("click", () => pick(current - 1));
  root.querySelector('[data-mc="1"]').addEventListener("click", () => pick(current + 1));
  toggle.addEventListener("click", () => { stopped = !stopped; schedule(); });
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    schedule();
  }, { threshold: 0.35 }).observe(root);
  show(0);

  // A product link opens that product in the circle; an industry link brings
  // its card to the middle of the screen and marks it.
  const names = ["clinic", "hospital", "lab", "pharmacy", "queue", "secure", "visitor", "workforce", "asset-inventory", "mobile"];
  function open(hash, smooth) {
    const behavior = smooth && !window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "smooth" : "instant";
    const index = names.indexOf(hash.replace("#nextosis-", ""));
    if (hash.startsWith("#nextosis-") && index >= 0) {
      pick(index);
      root.scrollIntoView({ behavior, block: "start" });
      return true;
    }
    const card = hash.startsWith("#industry-") && document.getElementById(hash.slice(1));
    if (card) {
      document.querySelectorAll(".is-picked").forEach((el) => el.classList.remove("is-picked"));
      card.classList.add("is-picked");
      card.scrollIntoView({ behavior, block: "center" });
      return true;
    }
    return false;
  }
  document.addEventListener("click", (event) => {
    const link = event.target.closest('a[href^="#nextosis-"], a[href^="#industry-"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const hash = link.getAttribute("href");
    if (!open(hash, true)) return;
    event.preventDefault();
    window.history.pushState(null, "", hash);
  });
  window.addEventListener("popstate", () => open(window.location.hash, false));
  if (open(window.location.hash, false)) {
    window.addEventListener("load", () => [60, 500, 1100].forEach((ms) => window.setTimeout(() => open(window.location.hash, false), ms)));
  }
})();

// Home department tour: one app screen per desk, changing every 5 seconds
// while on screen. A tap or an arrow key shows one and stops it.
(function () {
  const root = document.querySelector("[data-tour]");
  if (!root) return;
  const tabs = Array.from(root.querySelectorAll('[role="tab"]'));
  const panels = Array.from(root.querySelectorAll('[role="tabpanel"]'));
  const strip = root.querySelector(".tour-tabs");
  const line = root.querySelector(".tour-done");
  let current = 0;
  let timer = null;
  let visible = false;
  let stopped = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function show(index) {
    current = (index + tabs.length) % tabs.length;
    tabs.forEach((tab, i) => {
      tab.setAttribute("aria-selected", String(i === current));
      tab.tabIndex = i === current ? 0 : -1;
      panels[i].hidden = i !== current;
    });
    line.style.strokeDasharray = `${((current + 1) * 700) / tabs.length} 800`;
    const tab = tabs[current];
    strip.scrollTo({ left: tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2, behavior: stopped ? "auto" : "smooth" });
  }

  function schedule() {
    window.clearTimeout(timer);
    if (stopped || !visible || document.hidden) return;
    timer = window.setTimeout(() => { show(current + 1); schedule(); }, 5000);
  }

  function stop() {
    stopped = true;
    schedule();
  }

  tabs.forEach((tab, i) => tab.addEventListener("click", () => { stop(); show(i); }));
  strip.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    stop();
    show(current + (event.key === "ArrowRight" ? 1 : -1));
    tabs[current].focus();
  });
  root.addEventListener("pointerenter", (event) => { if (event.pointerType === "mouse") { visible = false; schedule(); } });
  root.addEventListener("pointerleave", (event) => { if (event.pointerType === "mouse") { visible = true; schedule(); } });
  root.addEventListener("focusin", (event) => { if (event.target.matches(":focus-visible")) stop(); });
  document.addEventListener("visibilitychange", schedule);
  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    schedule();
  }, { threshold: 0.4 }).observe(root);
  show(0);
})();

// Footer year: always the current year from the visitor's date.
document.querySelectorAll("[data-year]").forEach((el) => {
  el.textContent = String(new Date().getFullYear());
});

// Long text pages (legal and blog articles): a list of sections on the left
// and a help card on the right, so the text sits across the whole page.
(function () {
  const text = document.querySelector(".legal-content");
  if (!text) return;
  const heads = Array.from(text.querySelectorAll("h2"));
  const layout = document.createElement("div");
  layout.className = "doc";
  text.before(layout);

  const nav = document.createElement("nav");
  nav.className = "doc-nav";
  nav.setAttribute("aria-label", "On this page");
  const title = document.createElement("p");
  title.textContent = "On this page";
  const list = document.createElement("ol");
  const links = heads.map((head, i) => {
    if (!head.id) head.id = `section-${i + 1}`;
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = `#${head.id}`;
    link.textContent = head.textContent.trim();
    item.append(link);
    list.append(item);
    return link;
  });
  nav.append(title, list);

  const help = document.createElement("aside");
  help.className = "doc-help";
  help.setAttribute("aria-label", "Contact us");
  const article = text.classList.contains("blog-article");
  const lines = article
    ? ["See it in your own clinic", "We can show you with your own departments and prices.", "/#contact", "Request a Demo"]
    : ["Have a question?", "Write to us or call, and our team will help you.", "mailto:info@nextosis.com", "Email us"];
  const head = document.createElement("h2");
  head.textContent = lines[0];
  const body = document.createElement("p");
  body.textContent = lines[1];
  const button = document.createElement("a");
  button.className = "btn btn-primary";
  button.href = lines[2];
  button.textContent = lines[3];
  const phone = document.createElement("a");
  phone.className = "doc-phone";
  phone.href = "tel:+919743876871";
  phone.textContent = "+91 97438 76871";
  help.append(head, body, button, phone);

  if (heads.length > 1) layout.append(nav);
  layout.append(text, help);

  function mark() {
    let current = 0;
    heads.forEach((item, i) => { if (item.getBoundingClientRect().top < 180) current = i; });
    links.forEach((link, i) => link.classList.toggle("on", i === current));
  }
  if (heads.length) {
    window.addEventListener("scroll", mark, { passive: true });
    mark();
  }
})();

// Careers: the open jobs, read from the BG platform (Platform > Job Openings).
// Nothing open, or no answer: the page stays as it is, with its "send your resume" panel.
(function () {
  const section = document.querySelector("[data-openings]");
  if (!section) return;
  const make = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  };

  function card(job) {
    const item = make("li", "job");
    const words = make("div");
    words.append(make("h3", "", job.title));
    words.append(make("p", "job-facts", [job.team, job.place, job.type].filter(Boolean).join(" · ")));
    words.append(make("p", "", job.summary));
    const points = (job.details || "").split("\n").map((line) => line.replace(/^[\s•*-]+/, "").trim()).filter(Boolean);
    if (points.length) {
      const more = make("details");
      more.append(make("summary", "", "What we look for"));
      const list = make("ul");
      points.forEach((point) => list.append(make("li", "", point)));
      more.append(list);
      words.append(more);
    }
    const side = make("div", "job-side");
    if (job.lastDate) {
      const [year, month, day] = job.lastDate.split("-").map(Number);
      const date = new Date(year, month - 1, day).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      side.append(make("p", "", `Apply by ${date}`));
    }
    const apply = make("a", "btn hs-btn-main", "Apply");
    apply.href = `mailto:info@nextosis.com?subject=${encodeURIComponent(`Application: ${job.title} (${job.place})`)}`;
    apply.setAttribute("aria-label", `Apply for ${job.title}`);
    side.append(apply);
    item.append(words, side);
    return item;
  }

  fetch(section.dataset.openings)
    .then((response) => (response.ok ? response.json() : []))
    .then((jobs) => {
      if (!Array.isArray(jobs) || !jobs.length) return;
      section.querySelector(".jobs").append(...jobs.map(card));
      section.hidden = false;
      document.querySelector("[data-cta]").textContent = "Don’t see your job? Send us your resume anyway";
      const link = document.querySelector('.car-btns a[href="#work"]');
      link.href = "#openings";
      link.textContent = jobs.length === 1 ? "See 1 Open Job" : `See ${jobs.length} Open Jobs`;
      if (window.location.hash === "#openings") section.scrollIntoView();
    })
    .catch(() => {});
})();
