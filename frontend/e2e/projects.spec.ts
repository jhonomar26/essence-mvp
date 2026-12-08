import { expect, test } from '@playwright/test';

const password = 'Passw0rd!x';

// Each run uses a fresh user so tests never see each other's projects.
async function registerUser(request: import('@playwright/test').APIRequestContext) {
  const email = `e2e-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const res = await request.post('/api/auth/register', { data: { email, password } });
  expect(res.ok()).toBeTruthy();
  const { token } = await res.json();
  return { email, token };
}

async function loginThroughUi(page: import('@playwright/test').Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/projects$/);
}

test('a new user lands on an empty projects list after login', async ({ page, request }) => {
  const { email } = await registerUser(request);

  await loginThroughUi(page, email);

  await expect(page.getByText('Tus proyectos aparecerán aquí')).toBeVisible();
});

test('the projects list shows what the real API returns', async ({ page, request }) => {
  const { email, token } = await registerUser(request);
  const created = await request.post('/api/projects', {
    headers: { Authorization: `Bearer ${token}` },
    data: { name: 'E2E project', description: 'Created by the API', phase: 'Discovery' },
  });
  expect(created.status()).toBe(201);

  await loginThroughUi(page, email);

  await expect(page.getByText('E2E project')).toBeVisible();
  await expect(page.getByText('Created by the API')).toBeVisible();
  await expect(page.getByText('Discovery')).toBeVisible();
});

test('a user creates a project from the UI and then deletes it', async ({ page, request }) => {
  const { email } = await registerUser(request);
  await loginThroughUi(page, email);

  await page.getByRole('button', { name: 'Nuevo proyecto' }).click();
  await page.getByLabel('Nombre').fill('UI project');
  await page.getByLabel('Fase (opcional)').fill('Plan');
  await page.getByRole('button', { name: 'Crear' }).click();
  await expect(page.getByText('UI project')).toBeVisible();

  await page.reload();
  await expect(page.getByText('UI project')).toBeVisible();

  await page.getByRole('button', { name: 'Eliminar UI project' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar' }).click();
  await expect(page.getByText('Tus proyectos aparecerán aquí')).toBeVisible();
});
