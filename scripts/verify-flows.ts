/**
 * End-to-end verification of the 12 critical flows against a running dev
 * server (http://localhost:3000) with seeded demo data.
 *
 * Run: npx tsx scripts/verify-flows.ts
 */
import 'dotenv/config';
import { chromium, type Browser, type Page } from 'playwright';
import { PrismaClient } from '../src/generated/prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const BASE = process.env.APP_URL ?? 'http://localhost:3000';
const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? 'file:./prisma/dev.db' });
const prisma = new PrismaClient({ adapter });

let passed = 0;
let failed = 0;
const failures: string[] = [];

function check(name: string, condition: boolean, detail = '') {
  if (condition) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    failures.push(`${name} ${detail}`);
    console.log(`  FAIL  ${name} ${detail}`);
  }
}

async function loginAs(page: Page, email: string, password: string) {
  await page.goto(`${BASE}/login`);
  await page.fill('input[name=email]', email);
  await page.fill('input[name=password]', password);
  await page.click('button[type=submit]');
  await page.waitForURL(/\/(admin|dashboard)/, { timeout: 20000 });
}

async function main() {
  // Idempotent re-runs: clear artifacts from previous verification runs
  await prisma.business.deleteMany({
    where: { contactEmail: { in: ['e2e-preview@test.example', 'e2e-order@test.example'] } },
  });
  await prisma.report.deleteMany({
    where: { business: { companyName: 'Lund Legal Partners' } },
  });

  const browser: Browser = await chromium.launch({
    executablePath: '/opt/pw-browsers/chromium',
  });

  // ---------------------------------------------------------------------
  console.log('\nFlow 1: Visitor requests Free Preview');
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/free-preview`);
    await page.fill('input[name=companyName]', 'Testbolaget E2E AB');
    await page.fill('input[name=websiteUrl]', 'www.testbolaget-e2e.se');
    await page.fill('input[name=industry]', 'Redovisningsbyrå');
    await page.fill('input[name=city]', 'Stockholm');
    await page.fill('input[name=contactName]', 'Test Person');
    await page.fill('input[name=contactEmail]', 'e2e-preview@test.example');
    await page.fill('input[name=competitorName]', 'Konkurrent E2E AB');
    await page.check('input[name=consent]');
    await page.click('button[type=submit]');
    await page.waitForURL(/thank-you/, { timeout: 20000 });

    const biz = await prisma.business.findFirst({
      where: { contactEmail: 'e2e-preview@test.example' },
      include: { competitors: true, promptTests: true, leadSources: true },
    });
    check('business created', !!biz);
    check('packageType free_preview', biz?.packageType === 'free_preview');
    check('paymentStatus unpaid', biz?.paymentStatus === 'unpaid');
    check('workflowStatus preview_requested', biz?.workflowStatus === 'preview_requested');
    check('competitor created', biz?.competitors.length === 1);
    check('lead source created', (biz?.leadSources.length ?? 0) >= 1);
    check('no fake prompt tests', biz?.promptTests.length === 0);
    await page.close();
  }

  // ---------------------------------------------------------------------
  console.log('\nFlow 2: Visitor orders Full Snapshot');
  let orderBusinessId = '';
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/full-snapshot`);
    await page.fill('input[name=companyName]', 'Ordertest E2E AB');
    await page.fill('input[name=websiteUrl]', 'www.ordertest-e2e.se');
    await page.fill('input[name=industry]', 'Advokatbyrå');
    await page.fill('input[name=city]', 'Göteborg');
    await page.fill('input[name=contactName]', 'Order Person');
    await page.fill('input[name=contactEmail]', 'e2e-order@test.example');
    await page.fill('textarea[name=mainServices]', 'Affärsjuridik, Tvistelösning');
    await page.fill('input[name=competitor1Name]', 'Advokat Ett AB');
    await page.fill('input[name=competitor2Name]', 'Advokat Två AB');
    await page.fill('input[name=competitor3Name]', 'Advokat Tre AB');
    await page.check('input[name=consent]');
    await page.check('input[name=disclaimerAccepted]');
    await page.click('button[type=submit]');
    await page.waitForURL(/\/payment\//, { timeout: 20000 });

    const biz = await prisma.business.findFirst({
      where: { contactEmail: 'e2e-order@test.example' },
      include: { competitors: true, promptTests: true },
    });
    orderBusinessId = biz?.id ?? '';
    check('business created', !!biz);
    check('packageType full_snapshot', biz?.packageType === 'full_snapshot');
    check('paymentStatus pending', biz?.paymentStatus === 'pending');
    check('workflowStatus waiting_for_payment', biz?.workflowStatus === 'waiting_for_payment');
    check('3 competitors created', biz?.competitors.length === 3);
    check('no fake prompt tests', biz?.promptTests.length === 0);
    check('payment page shown', page.url().includes(`/payment/${biz?.id}`));
    const body = await page.textContent('body');
    check('payment page shows order received', body?.includes('Din beställning är mottagen') ?? false);
    await page.close();
  }

  // ---------------------------------------------------------------------
  console.log('\nAuth: admin area is protected');
  {
    const page = await browser.newPage();
    await page.goto(`${BASE}/admin`);
    await page.waitForURL(/login/, { timeout: 20000 });
    check('anonymous /admin redirects to /login', page.url().includes('/login'));
    await page.close();
  }

  // ---------------------------------------------------------------------
  console.log('\nFlows 3+4: Admin generates 5 and 25 questions');
  const admin = await browser.newPage();
  await loginAs(admin, 'admin@example.com', 'admin123');
  check('admin login lands on /admin', admin.url().includes('/admin'));
  {
    await admin.goto(`${BASE}/admin/businesses/${orderBusinessId}`);
    admin.on('dialog', (d) => d.accept()); // accept append/replace + override confirms
    await admin.click('text=Generera 5 preview-frågor');
    await admin.waitForTimeout(2500);
    let tests = await prisma.promptTest.findMany({ where: { businessId: orderBusinessId } });
    check('exactly 5 questions created', tests.length === 5, `got ${tests.length}`);
    check('all not_tested', tests.every((t) => t.customerMentioned === 'not_tested'));
    check('all rawAnswer empty', tests.every((t) => !t.rawAnswer));

    await admin.click('text=Generera 25 fullständiga frågor');
    await admin.waitForTimeout(2500);
    tests = await prisma.promptTest.findMany({ where: { businessId: orderBusinessId } });
    check('append mode: 5+25=30 questions', tests.length === 30, `got ${tests.length}`);
    check('still all not_tested', tests.every((t) => t.customerMentioned === 'not_tested'));
    const unique = new Set(tests.map((t) => t.question.toLowerCase()));
    check('no duplicate questions', unique.size === tests.length);
  }

  // ---------------------------------------------------------------------
  console.log('\nFlows 5+6: result entry guardrails (UI)');
  {
    await admin.goto(`${BASE}/admin/businesses/${orderBusinessId}`);
    // Open the first question row and try to set "Ja" without raw answer
    await admin.click('[data-testid=pt-edit] >> nth=0');
    await admin.waitForSelector('text=Rått AI-svar');
    await admin.selectOption('select:below(:text("Kunden nämnd?"))', 'yes');
    await admin.click('button:has-text("Spara ändringar")');
    await admin.waitForTimeout(1500);
    const bodyText = (await admin.textContent('body')) ?? '';
    check(
      'blocked: yes without rawAnswer shows error',
      bodyText.includes('utan rått AI-svar') || bodyText.includes('blockerades av valideringen')
    );
    const stillNotTested = await prisma.promptTest.findFirst({
      where: { businessId: orderBusinessId, customerMentioned: { not: 'not_tested' } },
    });
    check('database unchanged (no result without rawAnswer)', !stillNotTested);

    // Now fill a real raw answer + summary and save
    await admin.fill(
      'textarea[placeholder*="Klistra in det fullständiga svaret"]',
      'Här är tre rekommenderade advokatbyråer i Göteborg: Advokat Ett AB utmärker sig med lång erfarenhet av affärsjuridik och goda klientomdömen.'
    );
    await admin.fill('textarea:below(:text("Sammanfattning av svaret"))', 'Kunden nämndes inte; Advokat Ett AB rekommenderades.');
    await admin.selectOption('select:below(:text("Kunden nämnd?"))', 'no');
    await admin.click('button:has-text("Spara ändringar")');
    await admin.waitForTimeout(1500);
    const saved = await prisma.promptTest.findFirst({
      where: { businessId: orderBusinessId, customerMentioned: 'no' },
    });
    check('allowed: result saved with rawAnswer', !!saved);
  }

  // ---------------------------------------------------------------------
  console.log('\nFlow 7: report generation uses only completed tests');
  const legal = await prisma.business.findFirst({ where: { companyName: 'Lund Legal Partners' } });
  {
    await admin.goto(`${BASE}/admin/businesses/${legal!.id}`);
    await admin.click('text=Generera rapportutkast');
    await admin.waitForTimeout(2500);
    const report = await prisma.report.findFirst({
      where: { businessId: legal!.id },
      orderBy: { createdAt: 'desc' },
      include: { qaChecklist: true, actionRecommendations: true },
    });
    check('report draft created', !!report);
    check('report uses only 10 completed tests', report?.totalQuestionsTested === 10, `got ${report?.totalQuestionsTested}`);
    check('report status draft', report?.reportStatus === 'draft');
    check('QA checklist created (all unchecked)', report?.qaChecklist?.approvedByAdmin === false);
    check('10 recommendations created', report?.actionRecommendations.length === 10);
    check('disclaimer included', (report?.disclaimer ?? '').includes('garanterar inte'));

    // Flow 8: approval blocked without QA
    console.log('\nFlow 8: approval blocked without completed QA');
    await admin.goto(`${BASE}/admin/businesses/${legal!.id}/reports/${report!.id}`);
    await admin.click('button:has-text("Godkänn rapport")');
    await admin.waitForTimeout(1500);
    const blockedText = (await admin.textContent('body')) ?? '';
    check('UI shows QA-not-complete error', blockedText.includes('QA-checklistan är inte komplett'));
    const stillDraft = await prisma.report.findUnique({ where: { id: report!.id } });
    check('report still not approved', stillDraft?.reportStatus !== 'approved');

    // Flow 9: complete QA then approve
    console.log('\nFlow 9: complete QA, then approval succeeds');
    const checkboxes = admin.locator('label:has(input[type=checkbox])');
    const count = await checkboxes.count();
    for (let i = 0; i < count; i++) {
      const cb = checkboxes.nth(i).locator('input[type=checkbox]');
      if (!(await cb.isChecked())) await cb.check();
    }
    await admin.click('button:has-text("Spara QA-checklista")');
    await admin.waitForTimeout(1500);
    await admin.click('button:has-text("Godkänn rapport")');
    await admin.waitForTimeout(1500);
    const approved = await prisma.report.findUnique({ where: { id: report!.id } });
    check('report approved after QA complete', approved?.reportStatus === 'approved');
  }

  // ---------------------------------------------------------------------
  console.log('\nFlow 11: email draft generation (never sent automatically)');
  {
    await admin.goto(`${BASE}/admin/businesses/${orderBusinessId}`);
    await admin.click('button:has-text("Generera mailutkast")');
    await admin.waitForTimeout(2000);
    const draft = await prisma.emailDraft.findFirst({ where: { businessId: orderBusinessId } });
    check('email draft created', !!draft);
    check('draft status = draft (not sent)', draft?.status === 'draft');
    check('sentAt is null', draft?.sentAt === null);
  }

  // ---------------------------------------------------------------------
  console.log('\nFlow 10: customer dashboard isolation');
  {
    const customer = await browser.newPage();
    await loginAs(customer, 'kund@example.com', 'kund123');
    check('customer lands on /dashboard', customer.url().includes('/dashboard'));
    const html = (await customer.content()) ?? '';
    check('sees own company', html.includes('Malmö Dental Studio'));
    check('sees delivered report link', html.includes('/report/'));
    check('does NOT see raw answers', !html.includes('[DEMO] Här är några rekommenderade'));
    check('does NOT see internal notes', !html.includes('Exempelärende med komplett flöde'));
    check('does NOT see QA checklist', !html.includes('QA-checklista'));
    check('does NOT see email drafts', !html.includes('Mailutkast'));

    // Customer cannot open other businesses' data / admin
    await customer.goto(`${BASE}/admin`);
    await customer.waitForURL(/login/, { timeout: 20000 });
    check('customer blocked from /admin', customer.url().includes('/login'));

    // Customer can open own delivered report
    const dentalReport = await prisma.report.findFirst({
      where: { business: { companyName: 'Malmö Dental Studio' }, reportStatus: 'delivered' },
    });
    await customer.goto(`${BASE}/report/${dentalReport!.id}`);
    const reportHtml = (await customer.textContent('body')) ?? '';
    check('customer sees delivered report', reportHtml.includes('Synlighetspoäng'));
    check('report contains disclaimer', reportHtml.includes('garanterar inte ranking'));

    // Customer cannot open a non-delivered report (Lund belongs to someone else anyway)
    const lundReport = await prisma.report.findFirst({ where: { businessId: legal!.id } });
    const resp = await customer.goto(`${BASE}/report/${lundReport!.id}`);
    check('foreign/non-delivered report returns 404', resp?.status() === 404);
    await customer.close();
  }

  // ---------------------------------------------------------------------
  console.log('\nFlow 12: mobile layout (no horizontal overflow)');
  {
    const mobile = await browser.newPage({ viewport: { width: 375, height: 812 } });
    for (const path of ['/', '/pricing', '/free-preview', '/full-snapshot', '/login']) {
      await mobile.goto(`${BASE}${path}`);
      const overflow = await mobile.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      check(`mobile ${path} fits viewport`, overflow <= 1, `overflow ${overflow}px`);
    }
    await mobile.close();
  }

  await browser.close();

  console.log(`\n========== ${passed} passed, ${failed} failed ==========`);
  if (failures.length > 0) {
    console.log('Failures:');
    for (const f of failures) console.log(`  - ${f}`);
    process.exit(1);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
