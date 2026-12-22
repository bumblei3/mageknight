/**
 * Names the E2E tests that failed first and passed on the retry. The CI run
 * stays green, but they show up as warnings and in the job summary.
 * Usage: node scripts/report-flaky.mjs <playwright-json-report>
 */
import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file || !existsSync(file)) {
    console.log(`No Playwright report at ${file}: nothing to check.`);
    process.exit(0);
}

const flaky = [];
const walk = (suite) => {
    for (const spec of suite.specs ?? []) {
        if (spec.tests.some((test) => test.status === 'flaky')) flaky.push(spec);
    }
    (suite.suites ?? []).forEach(walk);
};
JSON.parse(readFileSync(file, 'utf8')).suites.forEach(walk);

for (const { file: path, line, title } of flaky) {
    console.log(`::warning file=tests/e2e/${path},line=${line},title=Flaky E2E test::${title}`);
}
if (flaky.length > 0 && process.env.GITHUB_STEP_SUMMARY) {
    const rows = flaky.map(({ file: path, line, title }) => `- \`${path}:${line}\` ${title}`);
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ⚠️ Flaky E2E tests\n\n${rows.join('\n')}\n`);
}
console.log(`${flaky.length} flaky test(s).`);
