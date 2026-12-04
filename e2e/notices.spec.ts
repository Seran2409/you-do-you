import { expect, test, type Page } from '@playwright/test';

async function welcome(page: Page) {
  await page.goto('./');
  await page.getByRole('textbox', { name: 'Wie dürfen wir dich nennen?' }).fill('Seran');
  await page.getByRole('button', { name: "Los geht's" }).click();
}

test('banner when a newer version is online, reload button', async ({ page }) => {
  await welcome(page);
  const path = new URL(page.url()).pathname;
  // From now on the server answers with HTML that names another bundle hash.
  await page.route(
    (url) => url.pathname === path,
    async (route) => {
      const res = await route.fetch();
      const html = (await res.text()).replace(/entry-[0-9a-f]+\.js/, 'entry-0000newbuild.js');
      await route.fulfill({ response: res, body: html });
    },
  );
  await expect(page.getByText('Neue Version verfügbar')).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Schließen' }).click();
  await expect(page.getByText('Neue Version verfügbar')).toBeHidden();
});

test('backup reminder after a week of entries, "later" and export', async ({ page }) => {
  await welcome(page);
  const days = Object.fromEntries(
    Array.from({ length: 8 }, (_, i) => {
      const date = `2026-11-0${i + 1}`;
      return [date, { date, routines: {} }];
    }),
  );
  const backup = { settings: { name: 'Seran', language: 'de' }, todos: { a: { id: 'a', title: 'Steuer', scope: 'ewig', diff: 1, subs: [], done: false } }, routines: {}, days };
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  await expect(page.getByText('Noch keine Sicherung exportiert.')).toBeVisible();
  await page.getByRole('textbox', { name: 'Oder den Inhalt der JSON-Datei hier einfügen' }).fill(JSON.stringify(backup));
  await page.getByRole('button', { name: 'Prüfen' }).click();
  await page.getByRole('button', { name: 'Importieren' }).last().click();
  await expect(page.getByText('Daten importiert')).toBeVisible();
  await page.keyboard.press('Escape');

  await expect(page.getByText('Zeit für eine Sicherung')).toBeVisible();
  await page.getByRole('button', { name: 'Später erinnern' }).click();
  await expect(page.getByText('Zeit für eine Sicherung')).toBeHidden();

  // Exporting from the settings remembers the day.
  await page.getByRole('button', { name: 'Einstellungen' }).click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportieren' }).click();
  await download;
  await expect(page.getByText('Letzte Sicherung: Heute')).toBeVisible();
});
