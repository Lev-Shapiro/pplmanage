import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/people/org-chart');
});

function innermostNode(page: import('@playwright/test').Page, text: string) {
  return page.locator(
    `xpath=//div[contains(., "${text}")][not(.//div[contains(., "${text}")])]`,
  );
}

test('shows the Org chart heading and a People/Departments tab strip with People selected by default', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Org chart' })).toBeVisible();

  const peopleTab = page.getByRole('tab', { name: 'People' });
  const departmentsTab = page.getByRole('tab', { name: 'Departments' });

  await expect(peopleTab).toBeVisible();
  await expect(departmentsTab).toBeVisible();
  await expect(peopleTab).toHaveAttribute('aria-selected', 'true');
});

test('People chart renders an employee node for Timofey Tsushko, Head of RND Office', async ({ page }) => {
  const node = innermostNode(page, 'Timofey Tsushko');

  await expect(node).toBeVisible();
  await expect(node).toContainText('Head of RND Office');
});

test('switching to the Departments tab renders the WizardsDev root node with its descendant count', async ({ page }) => {
  await page.getByRole('tab', { name: 'Departments' }).click();

  const root = innermostNode(page, 'WizardsDev');

  await expect(root).toBeVisible();
  await expect(root).toContainText('93 people (89)');
});

test('the zoom-in control increases the chart canvas rendered scale', async ({ page }) => {
  const canvas = page.getByTestId('org-chart-canvas');
  await expect(canvas).toBeVisible();

  const readScale = () =>
    canvas.evaluate((element) => {
      const transform = getComputedStyle(element).transform;
      if (transform === 'none') return 1;
      const matrix = new DOMMatrix(transform);
      return Math.hypot(matrix.a, matrix.b);
    });

  const initialScale = await readScale();

  await page.getByRole('button', { name: 'Zoom in' }).click();

  await expect.poll(readScale).toBeGreaterThan(initialScale);
});

test('People tab opens at a legible scale rather than zoomed out to fit the whole forest', async ({ page }) => {
  const canvas = page.getByTestId('org-chart-canvas');
  await expect(canvas).toBeVisible();

  const readScale = () =>
    canvas.evaluate((element) => {
      const transform = getComputedStyle(element).transform;
      if (transform === 'none') return 1;
      const matrix = new DOMMatrix(transform);
      return Math.hypot(matrix.a, matrix.b);
    });

  await expect.poll(readScale).toBeGreaterThanOrEqual(0.9);

  const root = innermostNode(page, 'Kostiantyn Abramenkov');
  await expect(root).toBeVisible();
});

test.describe('collapse control real click', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('a real mouse click on a person node collapse control collapses and re-expands its subtree', async ({ page }) => {
    const managerNode = innermostNode(page, 'Kostiantyn Abramenkov');
    await expect(managerNode).toBeVisible();

    const reportNode = innermostNode(page, 'Andrii Kukuruza');
    await expect(reportNode).toBeVisible();

    const collapseButton = managerNode.getByRole('button', { name: /Collapse Kostiantyn Abramenkov's team/ });
    await collapseButton.click();

    await expect(reportNode).toBeHidden();

    const expandButton = managerNode.getByRole('button', { name: /Expand Kostiantyn Abramenkov's team/ });
    await expandButton.click();

    await expect(reportNode).toBeVisible();
  });
});

test.describe('wheel-zoom passive listener safety', () => {
  test.use({ viewport: { width: 1280, height: 600 } });

  test('wheel-zooming the canvas does not log a console error or scroll the page', async ({ page }) => {
    const consoleIssues: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' || message.type() === 'warning') {
        consoleIssues.push(message.text());
      }
    });

    const canvas = page.getByTestId('org-chart-canvas');
    await expect(canvas).toBeVisible();

    const readScale = () =>
      canvas.evaluate((element) => {
        const transform = getComputedStyle(element).transform;
        if (transform === 'none') return 1;
        const matrix = new DOMMatrix(transform);
        return Math.hypot(matrix.a, matrix.b);
      });

    const initialScale = await readScale();
    const initialScrollY = await page.evaluate(() => window.scrollY);
    const scrollableOverflow = await page.evaluate(
      () => document.documentElement.scrollHeight - document.documentElement.clientHeight,
    );
    expect(scrollableOverflow).toBeGreaterThan(50);

    const viewportBox = await canvas.locator('xpath=..').boundingBox();
    if (!viewportBox) throw new Error('org chart viewport bounding box not found');

    await page.mouse.move(viewportBox.x + viewportBox.width / 2, viewportBox.y + viewportBox.height / 2);
    await page.mouse.wheel(0, 300);

    await expect.poll(readScale).toBeLessThan(initialScale);

    const finalScrollY = await page.evaluate(() => window.scrollY);
    expect(finalScrollY).toBe(initialScrollY);
    expect(consoleIssues).toEqual([]);
  });
});
