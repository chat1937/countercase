"use strict";

// Run with node test.cjs. No packages, network, browser or keys required.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { studio, reading, comparison, dots, presets, lesson } = require("./app.js");
const read = name => fs.readFileSync(path.join(__dirname, name), "utf8");
const html = read("index.html");
const scripts = read("app.js");
const styles = read("style.css");

function checkPlot(course, grouped) {
  const points = dots(course, grouped);
  assert.equal(points.length, course.students);
  assert.equal(points.filter(d => d.filled).length, course.successes);
  assert.equal(new Set(points.map(d => d.column * 10 + d.row)).size, course.students);
  if (!grouped) return assert.ok(points.every(d => d.group === null));
  course.groups.forEach((group, i) => {
    const subset = points.filter(d => d.group === i);
    assert.equal(subset.length, group.students);
    assert.equal(subset.filter(d => d.filled).length, group.successes);
  });
}

let cases = 0, ties = 0, reversals = 0;
for (let x = 5; x < 100; x += 5) {
  for (let y = 5; y < 100; y += 5) {
    const a = studio("A", x);
    const b = studio("B", y);
    assert.deepEqual(a.groups.map(g => g.percent), [90, 50]);
    assert.deepEqual(b.groups.map(g => g.percent), [80, 40]);
    // Independent algebraic oracle. Count passing students per ten.
    assert.equal(5 * a.successes, 500 + 4 * x);
    assert.equal(5 * b.successes, 400 + 4 * y);
    for (const [cohort, share] of [[a, x], [b, y]]) {
      assert.equal(cohort.students, 200);
      assert.equal(cohort.groups[0].students, 2 * share);
      assert.equal(cohort.groups[1].students, 200 - 2 * share);
      assert.equal(cohort.percent * 2, cohort.successes);
      checkPlot(cohort, true);
    }
    assert.equal(a.percent === b.percent, y - x === 25);
    assert.equal(a.percent < b.percent, y - x > 25);
    if (x === y) assert.equal(a.percent - b.percent, 10);
    if (a.percent === b.percent) {
      assert.match(comparison(a, b), /tied/);
      ties++;
    } else if (a.percent < b.percent) {
      assert.match(comparison(a, b), /Studio B leads/);
      reversals++;
    } else assert.match(comparison(a, b), /Studio A leads/);
    cases++;
  }
}
assert.deepEqual([cases, ties, reversals], [361, 14, 91]);
for (const share of [-5, 0, 4, 11, 22.5, 100, NaN, Infinity, "5", null]) {
  assert.throws(() => studio("A", share), RangeError);
}
assert.throws(() => studio("C", 50), RangeError);
for (const [name, expected] of [["original", [58, 72]], ["tie", [60, 60]], ["equal", [70, 60]]]) {
  const pair = presets[name].map((share, i) => studio(i ? "B" : "A", share));
  assert.deepEqual(pair.map(item => item.percent), expected);
  pair.forEach(c => checkPlot(c, false));
}

const shelves = reading();
assert.deepEqual(shelves.map(s => s.percent), [70, 50]);
assert.deepEqual(shelves.map(s => s.groups.map(g => [g.successes, g.students])),
  [[[64, 80], [6, 20]], [[18, 20], [32, 80]]]);
shelves.forEach(c => checkPlot(c, true));
assert.deepEqual(shelves.map(s => s.groups.map(g => g.percent)), [[80, 30], [90, 40]]);

// Exercise UI handlers with real element names from index.html.
function element() {
  return {
    dataset: {}, classList: { toggle() {}, add() {}, remove() {} },
    setAttribute() {}, removeAttribute() {}, focus() {}, innerHTML: "", textContent: "",
    get valueAsNumber() { return Number(this.value); }
  };
}
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(ids.length, new Set(ids).size);
const ui = Object.fromEntries(ids.map(id => [id, element()]));
const buttons = {};
for (const kind of ["guess", "answer", "preset"]) {
  buttons["[data-" + kind + "]"] = [...html.matchAll(new RegExp('data-' + kind + '="([^"]+)"', "g"))]
    .map(m => ({ ...element(), dataset: { [kind]: m[1] } }));
  assert.equal(buttons["[data-" + kind + "]"].length, 3);
}
buttons[".steps span"] = [element(), element(), element()];
global.document = { getElementById: id => ui[id], querySelectorAll: key => buttons[key] };
global.window = { scrollTo() {} };
lesson();
for (const guess of buttons["[data-guess]"]) {
  assert.match(ui.gap.textContent, /Studio B leads by 14/);
  assert.doesNotMatch(ui.studios.innerHTML, /Returning/);
  guess.onclick();
  assert.equal(ui.lesson.dataset.stage, "explore");
  assert.match(ui.studios.innerHTML, /Returning/);
  assert.match(ui.workA.textContent, /36 \+ 80.*58%/);
  assert.match(ui.workB.textContent, /128 \+ 16.*72%/);
  assert.equal(ui.apply.disabled, true);
  ui.apply.onclick();
  assert.equal(ui.lesson.dataset.stage, "explore");
  buttons["[data-preset]"][1].onclick();
  assert.match(ui.gap.textContent, /tied at 60%/);
  assert.equal(ui.apply.disabled, true);
  ui.shareA.value = "30";
  ui.shareA.oninput();
  assert.match(ui.gap.textContent, /Studio A leads by 2/);
  assert.equal(ui.apply.disabled, false);
  buttons["[data-preset]"][2].onclick();
  assert.match(ui.gap.textContent, /Studio A leads by 10/);
  ui.apply.onclick();
  assert.equal(ui.lesson.dataset.stage, "apply");
  assert.match(ui.gap.textContent, /Shelf A leads by 20/);
  const [total, cause, compare] = buttons["[data-answer]"];
  total.onclick();
  assert.match(ui.response.textContent, /each length/);
  assert.equal(ui.again.hidden, true);
  cause.onclick();
  assert.match(ui.response.textContent, /Motivation/);
  compare.onclick();
  assert.match(ui.response.textContent, /Exactly/);
  assert.equal(ui.again.hidden, false);
  assert.ok(total.disabled && cause.disabled && compare.disabled);
  ui.again.onclick();
  assert.equal(ui.lesson.dataset.stage, "predict");
  assert.ok(ui.response.hidden && ui.again.hidden && !total.disabled);
}
delete global.document;
delete global.window;
assert.doesNotMatch(html + scripts + styles, /https?:|localStorage|sessionStorage|fetch\(|XMLHttpRequest|navigator\.|@import|document\.cookie/);
assert.match(html, /connect-src 'none'/);
console.log(JSON.stringify({ ok: true, cases, ties, reversals, predictionPaths: 3, transferOptions: 3 }));
