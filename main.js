const QUESTIONS = [
  {
    level: "Junior",
    title: "Removing inside a loop",
    code: `numbers = [2, 4, 5, 6]

for n in numbers:
    if n % 2 == 0:
        numbers.remove(n)

print(numbers)`,
    options: ["[5]", "[4, 5]", "[2, 4, 5, 6]", "RuntimeError: list changed size"],
    answer: 1,
    why: "Removing 2 shifts everything left, so 4 moves into the place the loop has already passed and is never checked. Build a new list instead: [n for n in numbers if n % 2 != 0].",
  },
  {
    level: "Intermediate",
    title: "Cached permissions",
    code: `from functools import lru_cache

@lru_cache(maxsize=None)
def permissions(role):
    return ["read"]

admin = permissions("admin")
admin.append("delete")

print(permissions("admin"), permissions("guest"))`,
    options: [
      "['read'] ['read']",
      "['read', 'delete'] ['read']",
      "['read', 'delete'] ['read', 'delete']",
      "TypeError: unhashable type: 'list'",
    ],
    answer: 1,
    why: "The cache keeps the list object itself, not a copy, so append changes what every later admin call receives. Guest has its own cache entry. Return something immutable, such as a tuple, from cached functions.",
  },
  {
    level: "Senior",
    title: "Two withdrawals at once",
    code: `import asyncio

balance = 100

async def withdraw(amount):
    global balance
    if balance >= amount:
        await asyncio.sleep(0)   # e.g. an audit log call
        balance -= amount

async def main():
    await asyncio.gather(withdraw(80), withdraw(80))
    print(balance)

asyncio.run(main())`,
    options: ["20", "100", "-60", "20 or -60, it changes from run to run"],
    answer: 2,
    why: "One thread doesn't mean no race conditions. Both tasks pass the check while the balance is still 100, because each one pauses at await before subtracting. Check and update together, or hold an asyncio.Lock around both.",
  },
];

const MESSAGES = [
  "Everyone starts somewhere. Short drills on the basics are where these start to feel automatic.",
  "A good start. The ones you missed show you exactly what to train next.",
  "Strong. One miss is the kind of gap that's hard to notice on your own.",
  "All three, from junior to senior. The next step would be fixing bugs like these in real code, with a timer.",
];

const $ = (selector) => document.querySelector(selector);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

/* Drill: one question at a time */
const ask = $("#ask");
let at = 0;
let score = 0;

function colorCode(text) {
  const parts = text.split(/(#.*|"[^"]*"|\b(?:import|from|async|await|def|class|return|if|global|for|in|continue|pass)\b|\w+(?=\())/);
  return parts.map((part, i) => {
    if (i % 2 === 0 || part[0] === '"') return part;
    if (part[0] === "#") return el("u", { textContent: part });
    if (parts[i + 1]?.[0] === "(") {
      return parts[i - 2] === "def" ? el("i", { textContent: part }) : part;
    }
    return el("b", { textContent: part });
  });
}

function setBars(count) {
  document.querySelectorAll(".bars span").forEach((bar, i) => bar.classList.toggle("on", i < count));
}

function backToDrill() {
  if ($("#drill").getBoundingClientRect().top < 0) $("#drill").scrollIntoView();
}

function showQuestion(moveFocus) {
  const q = QUESTIONS[at];
  setBars(at + 1);
  $("#code-title").textContent = `Question ${at + 1} of ${QUESTIONS.length} · ${q.level} · ${q.title}`;
  $("#code").replaceChildren(...colorCode(q.code));
  const heading = el("h3", { textContent: "What does this print?", tabIndex: -1 });
  const why = el("p", { className: "why" });
  why.setAttribute("role", "status");
  const options = q.options.map((text, i) =>
    el("button", { type: "button", className: "opt", onclick: () => answer(i, options, why) }, el("span", { textContent: text }))
  );
  ask.replaceChildren(heading, el("div", { className: "opts" }, ...options), why);
  if (moveFocus) {
    heading.focus({ preventScroll: true });
    backToDrill();
  }
}

function answer(choice, options, why) {
  const q = QUESTIONS[at];
  const correct = choice === q.answer;
  if (correct) score++;
  options.forEach((option) => (option.disabled = true));
  options[q.answer].classList.add("right");
  options[q.answer].append(el("em", { className: "green", textContent: "Correct" }));
  if (!correct) {
    options[choice].classList.add("wrong");
    options[choice].append(el("em", { className: "amber", textContent: "Your answer" }));
  }
  why.textContent = (correct ? "Correct. " : "Not quite. ") + q.why;
  const last = at === QUESTIONS.length - 1;
  const next = el("button", {
    type: "button",
    className: "btn next",
    textContent: last ? "See my score" : "Next question",
    onclick: () => {
      if (last) return showScore();
      at++;
      showQuestion(true);
    },
  });
  why.after(next);
  next.focus({ preventScroll: true });
}

function showScore() {
  const heading = el("h3", { textContent: `You got ${score} of ${QUESTIONS.length}`, tabIndex: -1 });
  const again = el("button", {
    type: "button",
    className: "btn ghost",
    textContent: "Try again",
    onclick: () => {
      at = 0;
      score = 0;
      showQuestion(true);
    },
  });
  ask.replaceChildren(
    el("div", { className: "done" },
      heading,
      el("p", { textContent: MESSAGES[score] }),
      el("div", { className: "row" }, el("a", { className: "btn", href: "#join", textContent: "Hear when it opens" }), again))
  );
  heading.focus({ preventScroll: true });
  backToDrill();
}

showQuestion(false);

/* Log in: not open yet */
const soon = $("#soon");
$("#login").addEventListener("click", () => soon.showModal());
