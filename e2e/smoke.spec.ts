import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const EVIDENCE_DIR = path.join(process.cwd(), '.guardrails', 'evidence');

test('overview -> A429 PFD -> sign in -> cabin toggle', async ({ page }) => {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Overview Dashboard' })).toBeVisible();
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '01-overview.png') });

  await page.getByRole('button', { name: 'A429 PFD' }).click();
  await expect(page.getByRole('heading', { name: 'A429 PFD' })).toBeVisible();
  await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '02-a429-pfd.png') });

  const flightMapHeading = page.getByText('Flight Tracking Map (ND Moving Map)');
  await expect(flightMapHeading).toBeVisible();
  await flightMapHeading.scrollIntoViewIfNeeded();
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '02b-flight-map.png') });

  await page.getByRole('button', { name: 'Crew Sign In' }).click();
  await page.getByPlaceholder('Username').fill('engineer');
  await page.getByPlaceholder('Password').fill('demo');
  await page.getByRole('button', { name: 'Sign In', exact: true }).click();
  await expect(page.getByRole('button', { name: /engineer/i })).toBeVisible();

  await page.getByRole('button', { name: 'Lights & Climate' }).click();
  await expect(page.getByRole('heading', { name: 'Cabin Lights & Climate' })).toBeVisible();

  const firstSwitch = page.getByRole('switch').first();
  const before = await firstSwitch.getAttribute('aria-checked');
  await firstSwitch.click();
  const after = await firstSwitch.getAttribute('aria-checked');
  expect(after).not.toBe(before);

  await page.getByRole('button', { name: 'Increase temperature' }).first().click();

  await page.screenshot({ path: path.join(EVIDENCE_DIR, '03-cabin.png') });

  await page.getByRole('button', { name: 'Network' }).click();
  await expect(page.getByRole('heading', { name: 'OpenWrt Network' })).toBeVisible();
  await expect(page.getByText('System Identity & Time (uci/system)')).toBeVisible();
  await expect(page.getByText('Firewall Traffic Rules (uci/firewall)')).toBeVisible();
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '04-network.png') });

  await page.getByRole('button', { name: 'Passenger' }).click();
  await expect(page.getByText('Private Cabin')).toBeVisible();
  await expect(page.getByText('Cabin Mood Scenes')).toBeVisible();
  await expect(page.getByText('Electronic Window Shades')).toBeVisible();
  await page.screenshot({ path: path.join(EVIDENCE_DIR, '05-passenger.png') });
});
