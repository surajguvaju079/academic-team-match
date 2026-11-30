import { test, expect } from '@playwright/test';
async function login(page, key) {
  await page.goto('/');
  await page.getByRole('textbox', {
    name: 'Email address',
    exact: true
  }).fill(`${key}@demo.teammatch.test`);
  await page.getByRole('textbox', {
    name: 'Password',
    exact: true
  }).fill('TeamMatch2026!');
  await page.getByRole('button', {
    name: 'Sign in',
    exact: true
  }).click();
  await expect(page.getByRole('heading', {
    name: /Hello,/
  })).toBeVisible();
}
test('student workspaces, private evidence controls, and navigation', async ({
  page
}) => {
  await login(page, 'tanisha');
  await page.getByRole('button', {
    name: 'Account & evidence',
    exact: true
  }).click();
  await expect(page.getByRole('heading', {
    name: 'Your account, your control.'
  })).toBeVisible();
  await expect(page.getByLabel('Upload private evidence')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', {
    name: 'Your account, your control.'
  })).toBeVisible();
  await page.goBack();
  await expect(page.getByRole('heading', {
    name: 'Hello, Tanisha'
  })).toBeVisible();
});
test('teacher project tools and academic review', async ({
  page
}) => {
  await login(page, 'maya');
  await page.getByRole('button', {
    name: 'Project studio',
    exact: true
  }).click();
  await expect(page.getByRole('button', {
    name: 'Duplicate project'
  }).first()).toBeVisible();
  await page.getByRole('button', {
    name: 'Academic reviews',
    exact: true
  }).click();
  await expect(page.getByRole('heading', {
    name: 'Academic verification'
  })).toBeVisible();
});
test('administrator catalogue and matching configuration', async ({
  page
}) => {
  await login(page, 'admin');
  await page.getByRole('button', {
    name: 'Catalogue',
    exact: true
  }).click();
  await expect(page.getByRole('heading', {
    name: 'Academic catalogue'
  })).toBeVisible();
  await page.getByRole('button', {
    name: 'Platform settings',
    exact: true
  }).click();
  await expect(page.getByRole('heading', {
    name: 'Explainable matching weights'
  })).toBeVisible();
  await expect(page.getByRole('button', {
    name: 'Save matching configuration'
  })).toBeVisible();
});
test('phone layouts fit the viewport', async ({
  page
}) => {
  await page.setViewportSize({
    width: 390,
    height: 844
  });
  await login(page, 'tanisha');
  for (const name of ['Explore projects', 'My profile', 'Account & evidence']) {
    await page.getByRole('button', {
      name: 'Open navigation'
    }).click();
    await page.getByRole('button', {
      name,
      exact: true
    }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  }
});
test('recovery interface never confirms account existence', async ({
  page
}) => {
  await page.goto('/?action=forgot');
  await page.getByRole('textbox', {
    name: 'Email address'
  }).fill('absent@example.test');
  await page.getByRole('button', {
    name: 'Send recovery email'
  }).click();
  await expect(page.getByRole('status')).toContainText('If the account exists');
});
