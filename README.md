# MIA 2026 · Tutorial 4

[Open the course website](https://leacharlotte.github.io/mia-2026-tutorial-4/)

A minimal English website containing only the inputs and outputs of the supplied `gini/app.R` and `atr/app.R` Shiny apps, arranged in two tabs.

Open `docs/index.html` directly, or run:

```sh
python3 -m http.server 8764 --directory docs
```

No build, dependencies, R runtime, or Shiny server are required. GitHub Pages publishes the `docs/` directory from the `main` branch. Changes pushed there are published automatically.

## Original app behavior

- Gini: enter incomes, click Update, adjust the 0–60% flat tax slider, and optionally redistribute revenue equally. Outputs are the original summary, pairwise income gaps and Lorenz curves.
- Tax: enter taxable income. Outputs are the occupied tax brackets, total payment, average tax rate and marginal tax rate.
- The default values, formulas and tax schedule come from the R code. Exact tax boundaries use the bracket below them, as in the original app. At zero income, the marginal rate is safely displayed as zero.
- Invalid income tokens are discarded as in the original Gini app; at most 100 numeric values are allowed.

## Verification

Run `node test-math.cjs` and `node --check docs/app.js`.
