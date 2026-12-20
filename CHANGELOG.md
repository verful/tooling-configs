## [2.0.0](https://github.com/verful/tooling-configs/compare/v1.6.0...v2.0.0) (2026-12-20)

### ⚠ BREAKING CHANGES

* **oxlint:** `verful()` now reports correctness, suspicious and perf rules and
  unused disable directives as errors, and enables the anti-slop type-escape rules and
  `landmines/no-comments` by default. The `perfectionist` option is removed (sort imports
  with oxfmt), and oxlint 1.78.0 or later is required.

### Features

* **adonisjs:** enforce controller, model and frontend boundaries ([1a9c5fb](https://github.com/verful/tooling-configs/commit/1a9c5fb68b640e4371186f86822414cd3314c73b))
* **commitlint:** add shared config-conventional export ([75fbfb6](https://github.com/verful/tooling-configs/commit/75fbfb6b86aac84fdf4b356ff17b0804bb14cae5))
* migrate tooling configs to OXC ([2df9813](https://github.com/verful/tooling-configs/commit/2df98130d43f6aaff985119d73b99e72f825fbbf))
* **oxfmt:** sort imports and Tailwind classes, ignore tool-written files ([7dc8fda](https://github.com/verful/tooling-configs/commit/7dc8fda5330898ee05e99dd952ff9982067d4801))
* **oxlint:** add the baseline plugin ([aaad2c5](https://github.com/verful/tooling-configs/commit/aaad2c56cd40db1ba1f09d1ca5450741a25e1b15))
* **oxlint:** make the no-unsafe rules opt-in and restrict() additive ([1db897a](https://github.com/verful/tooling-configs/commit/1db897aed0343a6cd62ee1bc5e5593b0106cef96))
* **oxlint:** make verful() strict by default ([ee31039](https://github.com/verful/tooling-configs/commit/ee310398873967fb1309de96b63afd4adbe90614))
* **oxlint:** scope the AdonisJS rules to an app folder and add the baseline folder rules ([7d3766e](https://github.com/verful/tooling-configs/commit/7d3766e79dd1ac9c179722a089724cdb2058d04f))
