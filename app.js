"use strict";

// A column always represents ten students. Rates are counts out of ten.
function record(label, columns, completedPerColumn) {
  return {
    label,
    students: columns * 10,
    successes: columns * completedPerColumn,
    percent: completedPerColumn * 10
  };
}

function cohort(label, groups) {
  const students = groups.reduce((n, g) => n + g.students, 0);
  const successes = groups.reduce((n, g) => n + g.successes, 0);
  const percent = successes * 100 / students;
  if (!Number.isInteger(percent)) throw new Error("This lesson needs exact whole percentages.");
  return { label, groups, students, successes, percent };
}

function studio(which, share) {
  if (!Number.isInteger(share) || share < 5 || share > 95 || share % 5 !== 0) {
    throw new RangeError("Use a returning share from 5 to 95 in steps of five.");
  }
  if (which !== "A" && which !== "B") throw new RangeError("Unknown studio.");
  const returning = share / 5;
  const lead = which === "A" ? 1 : 0;
  return cohort("Studio " + which, [
    record("Returning", returning, 8 + lead),
    record("First time", 20 - returning, 4 + lead)
  ]);
}

const presets = { original: [20, 80], tie: [25, 50], equal: [50, 50] };

function reading() {
  return [
    cohort("Shelf A", [record("Short", 8, 8), record("Long", 2, 3)]),
    cohort("Shelf B", [record("Short", 2, 9), record("Long", 8, 4)])
  ];
}

function comparison(a, b) {
  const delta = a.percent - b.percent;
  if (delta === 0) return "The overall rates are tied at " + a.percent + "%.";
  const gap = Math.abs(delta);
  return (delta > 0 ? a.label : b.label) + " leads by " + gap +
    " percentage point" + (gap === 1 ? "" : "s") + " overall.";
}

function dots(data, grouped) {
  const items = [];
  let column = 0;
  for (const [g, group] of data.groups.entries()) {
    for (let x = 0; x < group.students / 10; x++, column++) {
      for (let row = 0; row < 10; row++) {
        const filled = grouped ? row < group.percent / 10 : column * 10 + row < data.successes;
        items.push({ column, row, group: grouped ? g : null, filled });
      }
    }
  }
  return items;
}

const replies = {
  a: "A actually had the lower overall pass rate. Look closer, though. A led among both returning students and first-timers.",
  b: "B led overall, so it’s a tempting pick. Yet A had a higher pass rate for both returning students and first-timers.",
  unknown: "Right. The totals hide who enrolled. A had a higher pass rate for both returning students and first-timers."
};

const answers = {
  total: "Check each length. For short books, 80% of A and 90% of B finished. For long books the rates were 30% and 40%. Try again.",
  cause: "B leads within each length, but readers chose their own shelf. Motivation could matter too. Look for a claim that describes the results without assuming a cause.",
  compare: "Exactly. Eight in ten readers on A chose a short book, compared with two in ten on B. That mix puts A ahead overall. B leads at each length, but these choices cannot prove that a shelf caused better outcomes."
};

function lesson() {
  const byId = id => document.getElementById(id);
  const all = selector => [...document.querySelectorAll(selector)];
  const [a, b] = [byId("shareA"), byId("shareB")];
  let solved = false;

  // Only fixed labels and derived integers enter the figure markup.
  function graph(data, grouped) {
    const short = data.students === 100;
    const width = (data.students / 10) * 10 + (grouped ? 6 : 0);
    const circles = dots(data, grouped).map(d => {
      const x = d.column * 10 + 5 + (d.group === 1 ? 6 : 0);
      const y = 95 - d.row * 10;
      const tone = d.group === null ? "all" : d.group === 0 ? "first" : "second";
      return '<circle cx="' + x + '" cy="' + y + '" r="3.25" class="' + tone +
        (d.filled ? ' filled' : '') + '"/>';
    }).join("");
    const breakdown = grouped ? data.groups.map((g, i) =>
      '<div class="subgroup"><div class="key ' + (i === 0 ? 'first' : 'second') +
      '"><i class="dot"></i>' + g.label + '</div><strong>' + g.percent +
      '%</strong><span>' + g.successes + ' of ' + g.students + '</span></div>'
    ).join("") : "";
    const verb = short ? "finished" : "passed";
    return '<section class="cohort"><div class="metric"><h3>' + data.label + '</h3><strong>' +
      data.percent + '%</strong><span>' + data.successes + ' of ' + data.students +
      ' ' + verb + '</span></div><svg class="matrix" viewBox="0 0 ' + width +
      ' 100" aria-hidden="true">' + circles + '</svg>' +
      (grouped ? '<div class="breakdown">' + breakdown + '</div>' : '') + '</section>';
  }

  function show(data, grouped) {
    byId("studios").innerHTML = data.map(d => graph(d, grouped)).join("");
    byId("gap").textContent = comparison(...data);
  }

  function stage(name, title, context) {
    byId("lesson").dataset.stage = name;
    byId("prediction").hidden = name !== "predict";
    byId("experiment").hidden = name !== "explore";
    byId("transfer").hidden = name !== "apply";
    byId("lessonNote").hidden = name !== "explore";
    all(".steps span").forEach((step, i) => {
      const current = ["predict", "explore", "apply"].indexOf(name);
      if (i === current) step.setAttribute("aria-current", "step");
      else step.removeAttribute("aria-current");
      step.classList.toggle("past", i < current);
    });
    byId("question").innerHTML = title;
    byId("context").textContent = context;
    byId("question").focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function changeMix() {
    const shares = [a.valueAsNumber, b.valueAsNumber];
    const data = [studio("A", shares[0]), studio("B", shares[1])];
    for (const [i, letter] of ["A", "B"].entries()) {
      byId("value" + letter).textContent = shares[i] + "%";
      [a, b][i].setAttribute("aria-valuetext", shares[i] + "% returning students");
      const [returning, firstTime] = data[i].groups;
      byId("work" + letter).textContent = letter + "  (" + returning.successes + " + " +
        firstTime.successes + ") ÷ 200 = " + data[i].percent + "%";
    }
    for (const button of all("[data-preset]")) {
      const selected = presets[button.dataset.preset].every((v, i) => shares[i] === v);
      button.setAttribute("aria-pressed", String(selected));
    }
    show(data, true);
    const ahead = data[0].percent > data[1].percent;
    solved = solved || ahead;
    byId("apply").disabled = !solved;
    const note = byId("challenge");
    note.classList.toggle("achieved", solved);
    if (shares[0] === shares[1]) {
      note.textContent = "Same mix, same weights. A’s 10-point lead in each group now carries through to the total.";
    } else if (ahead) {
      note.textContent = "You flipped the lead! The group rates stayed fixed. Only the number of students in each group changed.";
    } else if (data[0].percent === data[1].percent) {
      note.textContent = "A tie overall. B’s larger share of returning students exactly offsets A’s lead in each group. Raise A’s share to put A ahead.";
    } else {
      note.textContent = "B has more returning students, who pass more often. Can you put A ahead overall? Try a different mix.";
    }
  }

  function setMix(key) {
    [a.value, b.value] = presets[key];
    changeMix();
  }

  function enter(guess) {
    solved = false;
    stage("explore", "The hidden <em>groups.</em>", replies[guess]);
    setMix("original");
  }

  function apply() {
    if (!solved) return;
    byId("case").textContent = "Case 02   /   Reading challenge";
    byId("figureTitle").textContent = "Book completion";
    byId("passKey").textContent = "Finished";
    byId("failKey").textContent = "Didn’t finish";
    stage("apply", "Another <em>reversal?</em>",
      "Each student chose a shelf and borrowed one book. Compare the share who finished reading by Friday, overall and for each book length.");
    show(reading(), true);
  }

  function answer(button) {
    const key = button.dataset.answer;
    const correct = key === "compare";
    const response = byId("response");
    for (const other of all("[data-answer]")) {
      other.classList.remove("incorrect", "correct");
      other.disabled = correct;
    }
    button.classList.add(correct ? "correct" : "incorrect");
    response.textContent = answers[key];
    response.hidden = false;
    response.classList.toggle("achieved", correct);
    byId("again").hidden = !correct;
    response.focus();
  }

  const start = {
    title: byId("question").innerHTML,
    context: byId("context").textContent,
    label: byId("case").textContent
  };
  function restart() {
    solved = false;
    byId("case").textContent = start.label;
    byId("figureTitle").textContent = "Final test results";
    byId("passKey").textContent = "Passed";
    byId("failKey").textContent = "Didn’t pass";
    byId("response").hidden = true;
    byId("again").hidden = true;
    byId("math").open = false;
    byId("apply").disabled = true;
    for (const button of all("[data-answer]")) {
      button.disabled = false;
      button.classList.remove("incorrect", "correct");
    }
    stage("predict", start.title, start.context);
    show([studio("A", 20), studio("B", 80)], false);
  }

  for (const button of all("[data-guess]")) button.onclick = () => enter(button.dataset.guess);
  for (const button of all("[data-preset]")) button.onclick = () => setMix(button.dataset.preset);
  for (const button of all("[data-answer]")) button.onclick = () => answer(button);
  a.oninput = b.oninput = changeMix;
  byId("apply").onclick = apply;
  byId("restart").onclick = byId("again").onclick = restart;
  show([studio("A", 20), studio("B", 80)], false);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { studio, reading, comparison, dots, presets, replies, answers, lesson };
}
if (typeof document !== "undefined") lesson();
