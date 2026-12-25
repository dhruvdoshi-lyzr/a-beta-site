/**
 * Shows what a developer gets: the files of an export. The example is a real export from the demo shop. When a
 * visitor leaves a comment on this page, it shows theirs too. Both are written by the kit's own code in kit.js.
 */
(() => {
  /** Where the kit keeps comments on a page without a backend. */
  const COMMENTS = "a-beta:comments";
  const LISTS = "a-beta:lists";
  const START = "START-HERE.md";
  const ABOUT = {
    [START]: "For your AI agent",
    "view.html": "The same, for you",
    "simple-changes.md": "Texts, colours, removals",
    "bundle.json": "The same, for tools",
  };

  const find = (id) => document.getElementById(id);
  const [list, page, name, save, hint, note] =
    ["zip-files", "zip-page", "zip-name", "zip-save", "zip-hint", "try-note"].map(find);
  const choices = { shop: find("zip-shop"), mine: find("zip-mine") };
  const viewer = new URL("../a-beta/viewer.html", document.currentScript.src);
  const calm = note.textContent;
  const example = { name: name.textContent, href: save.getAttribute("href") };

  /** What is open now: whose export, its bundle, and its files by their path. */
  let open = { whose: "shop", bundle: null, files: null };
  let frame = "";

  function make(tag, about = {}, ...inside) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(about)) element.setAttribute(key, value);
    element.append(...inside);
    return element;
  }

  function stored(key, none) {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? none;
    } catch {
      return none;
    }
  }

  // The kit writes only a small part of Markdown, and this shows only that. What people wrote stays plain text.

  const SIGNS = /\\([!-/:-@[-`{-~])|(`+)(.+?)\2|\*\*(.+?)\*\*|\[((?:\\.|[^\]\\])+)\]\(([^()\s]+)\)/g;

  function words(text) {
    const parts = [];
    let done = 0;
    for (const found of text.matchAll(SIGNS)) {
      const [all, sign, , code, bold, label, path] = found;
      parts.push(text.slice(done, found.index));
      done = found.index + all.length;
      if (sign) parts.push(sign);
      else if (code) parts.push(make("code", {}, code));
      else if (bold) parts.push(make("strong", {}, ...words(bold)));
      else parts.push(make("a", { href: "#output", "data-file": path.replace(/^(\.\.\/)+/, "") }, ...words(label)));
    }
    return [...parts, text.slice(done)];
  }

  const ITEM = /^(?:\d+\.|-) /;
  const isInside = (line) => /^ {2}/.test(line ?? "");

  function blocks(lines) {
    const found = [];
    let at = 0;
    const take = (fits) => {
      const from = at;
      while (at < lines.length && fits(lines[at], at)) at += 1;
      return lines.slice(from, at);
    };
    while (at < lines.length) {
      const line = lines[at];
      const [, marks] = /^(`{3,})\w*$/.exec(line) ?? [];
      const [, signs, title] = /^(#{1,3}) (.*)$/.exec(line) ?? [];
      if (!line.trim()) {
        at += 1;
      } else if (marks) {
        at += 1;
        found.push(make("pre", {}, take((each) => each !== marks).join("\n")));
        at += 1;
      } else if (signs) {
        at += 1;
        found.push(make(`h${signs.length + 2}`, {}, ...words(title)));
      } else if (line.startsWith("|")) {
        const [head, , ...rows] = take((each) => each.startsWith("|")).map((row) =>
          row.slice(2, -2).split(/ ?(?<!\\)\| ?/).map((cell) => cell.replaceAll("\\|", "|")),
        );
        const cells = (kind, row) => make("tr", {}, ...row.map((cell) => make(kind, {}, ...words(cell))));
        const body = make("tbody", {}, ...rows.map((row) => cells("td", row)));
        found.push(make("div", { class: "scroll" }, make("table", {}, make("thead", {}, cells("th", head)), body)));
      } else if (line.startsWith(">")) {
        const quoted = take((each) => each.startsWith(">")).map((each) => each.replace(/^> ?/, ""));
        found.push(make("blockquote", {}, ...blocks(quoted)));
      } else if (ITEM.test(line)) {
        const items = make(line[0] === "-" ? "ul" : "ol");
        while (ITEM.test(lines[at] ?? "")) {
          const first = lines[at].replace(ITEM, "");
          at += 1;
          const inner = take((each, place) => isInside(each) || (!each && isInside(lines[place + 1])));
          items.append(make("li", {}, ...words(first), ...blocks(inner.map((each) => each.slice(2)))));
          if (!lines[at] && ITEM.test(lines[at + 1] ?? "")) at += 1;
        }
        found.push(items);
      } else {
        const text = take((each) => each.trim() && !/^(#{1,3} |`{3}|\||>)/.test(each) && !ITEM.test(each));
        found.push(make("p", {}, ...words(text.join(" "))));
      }
    }
    return found;
  }

  function framed(html) {
    URL.revokeObjectURL(frame);
    frame = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    return make("iframe", { src: frame, title: "view.html, the export for people" });
  }

  function show(path) {
    const text = open.files.get(path);
    if (text === undefined) return;
    page.className = `zip-page ${path.split(".").pop()}`;
    page.setAttribute("aria-label", path);
    page.replaceChildren(
      ...(path.endsWith(".md")
        ? blocks(text.split("\n"))
        : [path.endsWith(".html") ? framed(text) : make("pre", {}, text)]),
    );
    page.scrollTop = 0;
    for (const button of list.querySelectorAll("button")) {
      button.setAttribute("aria-current", String(button.dataset.file === path));
    }
  }

  function aboutOf(path) {
    const comment = open.bundle.comments.find(({ id }) => path === `comments/${id}.md`);
    return ABOUT[path] ?? (comment?.said || "One request");
  }

  const nothingYet = () => [
    make("h3", {}, "Nothing here yet"),
    make("p", {}, "Click on anything on this page and say what should change. Then your own export shows up here."),
    make("button", { class: "act", type: "button", "data-try": "" }, "Leave a comment"),
  ];

  async function choose(whose, path = START) {
    const isMine = whose === "mine";
    const comments = isMine ? stored(COMMENTS, []) : null;
    for (const [each, button] of Object.entries(choices)) button.setAttribute("aria-pressed", String(each === whose));
    hint.hidden = !isMine || !comments.length;
    save.hidden = isMine && !comments.length;
    if (isMine && !comments.length) {
      open = { whose, bundle: null, files: null };
      name.textContent = "Your export";
      list.replaceChildren();
      page.className = "zip-page md";
      page.replaceChildren(...nothingYet());
      return;
    }
    try {
      const { contentsOf, makeBundle, withEarlier } = await import("./kit.js");
      const lists = stored(LISTS, {});
      const earlier = async (version) => lists[version] ?? null;
      const bundle = isMine
        ? makeBundle({ app: "a-beta-website", versions: {}, comments: await withEarlier(comments, comments, earlier) })
        : (await import("./example.js")).default;
      const answer = await fetch(viewer);
      if (!answer.ok) throw new Error(answer.statusText);
      const files = contentsOf({ bundle, files: new Map() }, await answer.text());
      const read = new TextDecoder();
      open = { whose, bundle, files: new Map([...files].map(([each, data]) => [each, read.decode(data)])) };
    } catch {
      page.replaceChildren(make("p", {}, "This only works when the page comes from a web server, not from the disk."));
      return;
    }
    const day = open.bundle.exported_at.slice(0, 10).replaceAll("-", "");
    name.textContent = isMine ? `a-beta-website-${day}.zip` : example.name;
    save.setAttribute("href", isMine ? "#output" : example.href);
    list.replaceChildren(
      ...[...open.files.keys()].map((each) =>
        make("li", {}, make("button", { type: "button", "data-file": each }, each, make("small", {}, aboutOf(each)))),
      ),
    );
    show(path);
  }

  /** The same ZIP that the kit's own Export would save, without attached files. */
  async function saveMine() {
    const { packBundle } = await import("./kit.js");
    const zip = await packBundle({ bundle: open.bundle, files: new Map() }, await (await fetch(viewer)).text());
    const link = make("a", { download: name.textContent });
    link.href = URL.createObjectURL(new Blob([zip.zip], { type: "application/zip" }));
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
  }

  find("zip").addEventListener("click", async (event) => {
    const target = event.target.closest("[data-file], [data-try]");
    if (!target) return;
    event.preventDefault();
    if ("try" in target.dataset) return find("try").click();
    if (open.files) show(target.dataset.file);
    else await choose(open.whose, target.dataset.file);
  });
  for (const [whose, button] of Object.entries(choices)) button.addEventListener("click", () => choose(whose));
  save.addEventListener("click", (event) => {
    if (open.whose !== "mine") return;
    event.preventDefault();
    saveMine();
  });

  let before = null;
  /** The kit doesn't say when a comment is saved, so this looks once a second. */
  function look() {
    const now = JSON.stringify(stored(COMMENTS, []));
    if (now === before || document.hidden) return;
    const count = JSON.parse(now).length;
    const isNew = before !== null && count > JSON.parse(before).length;
    before = now;
    choices.mine.textContent = count ? `Your comments (${count})` : "Your comments";
    if (count) {
      const link = make("a", { href: "#output" }, "See what a developer gets from it");
      note.replaceChildren(`You have left ${count === 1 ? "a comment" : `${count} comments`}. `, link, ".");
    } else note.textContent = calm;
    if (isNew || open.whose === "mine") choose("mine");
  }
  look();
  setInterval(look, 1000);
})();
