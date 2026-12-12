import type { Locator } from '@playwright/test'
import { test, expect } from './fixtures.js'

async function bounds(element: Locator) {
  await expect(element).toBeVisible()
  return (await element.boundingBox())!
}

const felt = 'rgb(23, 75, 64)'
const gold = 'rgb(237, 199, 129)'

for (const width of [1280, 390]) {
  test('R75 home panel, navigation and guide at ' + width, async ({ page }) => {
    const phone = width === 390
    await page.setViewportSize({ width, height: phone ? 844 : 720 })
    await page.goto('/')
    const header = page.getByRole('banner')
    const brand = header.getByRole('link', { name: 'Guandan' })
    const badge = brand.locator('b')
    const bar = await bounds(header)
    expect([bar.x, bar.y, bar.width, bar.height]).toEqual([0, 0, width, phone ? 50 : 64])
    await expect(header).toHaveCSS('border-bottom-width', '1px')
    await expect(brand).toHaveAttribute('href', '/')
    await expect(brand).toHaveCSS('font-family', /Georgia/)
    await expect(badge).toHaveText('♣')
    await expect(badge).toHaveCSS('color', gold)
    await expect(badge).toHaveCSS('background-color', felt)
    const square = await bounds(badge)
    expect(square.width).toEqual(square.height)
    await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(245, 243, 233)')
    await expect(page.locator('body')).toHaveCSS('color', 'rgb(38, 56, 47)')
    const panel = page.locator('.hero')
    const rect = await bounds(panel)
    expect(rect.x).toBeGreaterThanOrEqual(14)
    expect(rect.x).toBeLessThanOrEqual(56)
    expect(width - rect.x - rect.width).toBeCloseTo(rect.x)
    await expect(panel).toHaveCSS('background-color', felt)
    const heading = page.getByRole('heading', { name: 'Guandan', exact: true })
    const title = await bounds(heading)
    await expect(heading.locator('span')).toHaveText('掼 蛋')
    const sentence = page.getByText('A partnership card game. Play from two to ace with three bots at your table.')
    await expect(sentence).toBeVisible()
    const fan = panel.locator('[aria-hidden="true"]').filter({ has: page.locator('.poster') })
    const cards = fan.locator('.poster')
    await expect(cards).toHaveCount(3)
    const transforms = new Set<string>()
    for (const [i, face] of ['K♠', '2♥', 'A♣'].entries()) {
      const card = cards.nth(i)
      expect((await card.innerText()).replace(/\s/g, '')).toContain(face)
      const box = await bounds(card)
      transforms.add(await card.evaluate(el => getComputedStyle(el).transform))
      if (phone) expect(box.y + box.height).toBeLessThanOrEqual(title.y)
      else expect(box.x).toBeGreaterThan(width / 2)
    }
    expect(transforms.size).toBe(3)
    if (!phone) {
      expect(rect.height).toBeGreaterThanOrEqual(530)
      expect(title.x + title.width).toBeLessThanOrEqual(width / 2)
    }
    const signin = page.getByRole('link', { name: 'Sign in' })
    await expect(signin).toHaveCSS('background-color', gold)
    const signup = await bounds(page.getByRole('link', { name: 'Sign up' }))
    const primary = await bounds(signin)
    expect(signup.x).toBeGreaterThan(primary.x + primary.width)
    expect(signup.y).toBeLessThan(primary.y + primary.height)
    await header.getByRole('button', { name: '中文' }).click()
    await expect(heading.or(page.getByRole('heading', { name: '掼蛋', exact: true }))).toContainText('Guandan')
    await expect(page.getByText('四人两队的升级牌局。与三位机器人同桌，从2一路打到A。')).toBeVisible()
    await header.getByRole('link', { name: '关于' }).click()
    const guide = page.getByRole('article')
    const column = await bounds(guide)
    expect(column.width).toBeLessThanOrEqual(760)
    expect(column.x * 2 + column.width).toBeCloseTo(width)
    await expect(guide.getByRole('heading', { level: 2 })).toHaveCount(3)
    for (const h of await guide.getByRole('heading').all()) {
      await expect(h).toHaveCSS('font-family', /Georgia/)
      if (await h.evaluate(el => el.tagName === 'H2')) await expect(h).toHaveCSS('border-top-width', '1px')
    }
  })
}

test('R75 signed-in actions fill the column with room voice beside its checkbox', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('session', 'layout-fixture'))
  await page.route('**/api/invitations', route => route.fulfill({ json: [] }))
  await page.goto('/')
  const start = await bounds(page.getByRole('button', { name: 'Start a table with three bots' }))
  const checkbox = await bounds(page.getByRole('checkbox', { name: 'Room voice' }))
  const create = await bounds(page.getByRole('button', { name: 'Create private table' }))
  expect(start.width).toBeCloseTo(360)
  expect(create.width).toBeCloseTo(start.width)
  expect(checkbox.x).toBeCloseTo(start.x)
  expect(checkbox.width).toBeLessThan(24)
  expect(checkbox.y).toBeGreaterThan(start.y + start.height)
  expect(create.y).toBeGreaterThan(checkbox.y + checkbox.height)
})
