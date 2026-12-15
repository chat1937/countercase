# Countercase

An offline lesson on Simpson’s paradox and the limits of causal inference. Open `index.html` in a current browser with JavaScript enabled. Keep `style.css`, `app.js` and `checkpoint.js` alongside it. The lesson uses synthetic data and makes no external requests. Restart clears the current attempt.

For a scored session, choose the optional check before making your first prediction. Complete the lesson, take the second check and solve one unseen scenario. Review the arithmetic and optionally save the local JSON. The scoring protocol and limitations are in `EVALUATION.md`. Run `node test-checkpoint.cjs` to audit the six additional cases.

## Try the lesson

1. Decide whether two overall pass rates show which algebra studio teaches better. Choose any response to see the hidden groups.
2. Change the share of returning students. Try the tie and equal-mix presets. Expand the calculation to check your arithmetic. Put Studio A ahead to unlock the next case.
3. Apply the same reasoning to book completion. Try a causal claim to see how self-selection complicates that interpretation.

## Check the numbers

Studio A starts at (36 + 80) / 200 = 58%. Studio B starts at (128 + 16) / 200 = 72%. The returning and first-time rates are 90% and 50% in A, 80% and 40% in B. Each class has 200 students. A five-point move changes the group sizes by ten, keeping all counts exact. Equal shares give A a ten-point lead. At 50% returning in both studios, the totals are 70% and 60%.

Run `node test.cjs` with Node.js 18 or newer. Tests check all 361 mixes, the dot counts, the transfer case and each response path. No installation or build step is needed.

The simulated outcomes illustrate a statistical pattern. They do not measure teaching effectiveness or demonstrate a learning gain. AI tools assisted with code, examples, copy and tests.
