// End-to-end: PDFs in Chrome's own viewer, with the real model.

import path from 'node:path';
import { expect, test } from '@playwright/test';
import { apiCalls, FIXTURES, launch, overlay, toggle } from './helpers';

const READY = 120_000;

test('PDF: digest with page numbers, and Ask searches its text', async () => {
  const { context, sw } = await launch();
  const page = await context.newPage();
  await page.goto(`${FIXTURES}/article.pdf`);
  await toggle(sw, page);
  await expect(overlay(page)).toHaveAttribute('data-status', 'ready', { timeout: READY });
  await expect(page.getByTestId('source-kind')).toHaveText(/^PDF, \d+ pages$/);

  const points = page.getByTestId('point');
  const labels: string[] = [];
  for (let i = 0; i < (await points.count()); i++) {
    await points.nth(i).hover();
    const label = points.nth(i).getByTestId('source-label');
    if (await label.count()) labels.push(await label.innerText());
  }
  console.log('pages:', labels.join(', '));
  expect(labels.length).toBeGreaterThan(2);
  labels.forEach((l) => expect(l).toMatch(/^p\. \d+$/));

  await page.getByTestId('tab-ask').click();
  await page.getByTestId('ask-input').fill('What does it say about temperature, and on which page?');
  await page.getByTestId('ask-send').click();
  const answer = page.getByTestId('ask-answer');
  await expect(answer).toBeVisible({ timeout: READY });
  expect(await answer.innerText()).toMatch(/(page|p\.) ?\d/i);
  await context.close();
});

test('PDF: local file opens; scanned and locked files explain the problem', async () => {
  const { context, sw } = await launch();
  const open = async (url: string) => {
    const page = await context.newPage();
    await page.goto(url);
    await toggle(sw, page);
    return page;
  };
  const scanned = await open(`${FIXTURES}/scanned.pdf`);
  await expect(scanned.getByTestId('notice')).toContainText('probably a scan');
  const locked = await open(`${FIXTURES}/locked.pdf`);
  await expect(locked.getByTestId('notice')).toContainText('password');
  expect(await apiCalls(sw)).toBe(0);
  const local = await open(`file://${path.resolve('tests/fixtures/article.pdf')}`);
  await expect(local.getByTestId('source-kind')).toHaveText(/^PDF, \d+ pages$/);
  await context.close();
});
