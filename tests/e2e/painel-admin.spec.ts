import { expect, test, type Browser, type Page } from "@playwright/test";

/**
 * Telas administrativas: painel, lista de envios (filtros e estados), usuários (criar, redefinir senha, remover),
 * auditoria e conteúdo do tutorial (administrador x supervisor). Roda depois de flow.spec.ts (ordem alfabética)
 * e limpa o que cria, para não alterar os indicadores dos outros testes.
 */
const BASE = "http://localhost:3200";
const ADMIN = { username: "admin@intelite.local", password: "senha-e2e-123456" };

async function login(browser: Browser, creds: { username: string; password: string }): Promise<Page> {
  const ctx = await browser.newContext({ baseURL: BASE });
  const res = await ctx.request.post("/api/auth/login", { data: creds });
  expect(res.status()).toBe(200);
  return ctx.newPage();
}

test.describe.configure({ mode: "serial" });

test("painel: indicadores e atalhos carregam sem erro", async ({ browser }) => {
  const admin = await login(browser, ADMIN);
  await admin.goto("/admin");
  await expect(admin.getByRole("heading", { name: "Painel" })).toBeVisible();
  await expect(admin.getByRole("link", { name: "Auditoria" })).toBeVisible();
  await expect(admin).toHaveTitle(/Administração · SuportHub/);
});

test("envios: filtro por status vindo do endereço, busca, estado vazio e limpar filtros", async ({ browser }) => {
  const admin = await login(browser, ADMIN);
  const ids: string[] = [];
  for (const company of ["Painel Teste Alfa", "Painel Teste Beta"]) {
    const client = await browser.newContext({ baseURL: BASE, extraHTTPHeaders: { "x-forwarded-for": "10.77.0.1" } }); // IP próprio: não consome o limite de envios dos outros testes
    const r = await client.request.post("/api/atualizacao/submissions", { data: { company, contactName: "Pessoa " + company.split(" ").pop() } });
    expect(r.status()).toBe(200);
    ids.push((await r.json()).submission.id);
    await client.close();
  }

  // endereço com filtro: o select já vem marcado e a lista respeita
  await admin.goto("/admin/atualizacao?status=EM_ANDAMENTO&q=Painel%20Teste");
  await expect(admin.getByLabel("Status")).toHaveValue("EM_ANDAMENTO");
  await expect(admin.getByLabel("Buscar")).toHaveValue("Painel Teste");
  await expect(admin.locator("tbody tr")).toHaveCount(2);

  // busca mais específica reduz a lista; os indicadores continuam sendo do conjunto todo
  await admin.getByLabel("Buscar").fill("Beta");
  await expect(admin.locator("tbody tr")).toHaveCount(1);
  await expect(admin.locator("tbody tr").first()).toContainText("Painel Teste Beta");

  // sem resultado: mensagem e botão de limpar
  await admin.getByLabel("Buscar").fill("zzz-nao-existe");
  await expect(admin.getByText("Nenhum envio encontrado com esses filtros.")).toBeVisible();
  await admin.getByRole("button", { name: "Limpar filtros" }).first().click();
  await expect(admin.getByLabel("Buscar")).toHaveValue("");
  await expect(admin.locator("tbody tr").first()).toBeVisible();

  // abrir um envio: título, voltar e tentar de novo em envio inexistente
  await admin.goto(`/admin/atualizacao/envios/${ids[0]}`);
  await expect(admin.getByRole("heading", { name: /Pessoa Alfa/ })).toBeVisible();
  await admin.goto("/admin/atualizacao/envios/nao-existe");
  await expect(admin.locator(".alert[role=alert]")).toBeVisible();
  await expect(admin.getByRole("button", { name: "Tentar de novo" })).toBeVisible();

  // limpeza: exclui com o diálogo de confirmação (um) e pela API (outro)
  await admin.goto(`/admin/atualizacao/envios/${ids[0]}`);
  await admin.getByRole("button", { name: "Excluir envio" }).click();
  await admin.getByRole("dialog").getByRole("button", { name: "Cancelar" }).click();
  await expect(admin.getByRole("heading", { name: /Pessoa Alfa/ })).toBeVisible(); // cancelou: continua aqui
  await admin.getByRole("button", { name: "Excluir envio" }).click();
  await admin.getByRole("dialog").getByRole("button", { name: "Excluir", exact: true }).click();
  await expect(admin).toHaveURL(/\/admin\/atualizacao$/);
  expect((await admin.request.delete(`/api/admin/atualizacao/submissions/${ids[1]}`)).status()).toBe(200);
});

test("usuários: criar, validar senha, redefinir pelo diálogo, desativar a si mesmo e remover", async ({ browser }) => {
  const admin = await login(browser, ADMIN);
  await admin.goto("/admin/usuarios");
  await expect(admin.getByRole("heading", { name: "Usuários" })).toBeVisible();

  const nome = "Pessoa Painel";
  const email = "pessoa.painel@intelite.local";
  await admin.getByLabel("Nome", { exact: true }).fill(nome);
  await admin.getByLabel(/^Login/).fill(email);
  await admin.getByLabel(/Senha provisória/).first().fill("curta");
  await admin.getByRole("button", { name: "Criar usuário" }).click();
  await expect(admin.getByLabel(/Senha provisória/).first()).toHaveJSProperty("validity.tooShort", true); // o navegador barra senha curta
  // e o servidor também recusa (administrador/supervisor exigem 10 caracteres)
  const curta = await admin.request.post("/api/admin/users", { data: { name: "Sem Senha", username: "sem.senha@intelite.local", password: "123456789", role: "SUPERVISOR" } });
  expect(curta.status()).toBe(400);
  expect((await curta.json()).error).toMatch(/pelo menos 10/);

  await admin.getByLabel(/Senha provisória/).first().fill("provisoria-123");
  await admin.getByRole("button", { name: "Criar usuário" }).click();
  await expect(admin.getByText(new RegExp(`Usuário ${email} criado`))).toBeVisible();
  const linha = admin.locator("tr", { hasText: email });
  await expect(linha).toBeVisible();

  // o novo usuário entra com a senha provisória e só alcança "Minha conta"
  const nova = await browser.newContext({ baseURL: BASE });
  expect((await nova.request.post("/api/auth/login", { data: { username: email, password: "provisoria-123" } })).status()).toBe(200);
  expect((await nova.request.get("/api/feedback/members")).status()).toBe(403);
  expect((await nova.request.get("/api/auth/me")).status()).toBe(200);

  // redefinir senha pelo diálogo: campo de senha (não aparece digitado), cancelar não altera
  await linha.getByRole("button", { name: "Redefinir senha" }).click();
  const dlg = admin.getByRole("dialog");
  await expect(dlg.getByLabel(/Senha provisória/)).toHaveAttribute("type", "password");
  await dlg.getByRole("button", { name: "Cancelar" }).click();
  await expect(dlg).toBeHidden();
  await linha.getByRole("button", { name: "Redefinir senha" }).click();
  await dlg.getByLabel(/Senha provisória/).fill("outra-provisoria-456");
  await dlg.getByRole("button", { name: "Redefinir", exact: true }).click();
  await expect(admin.getByText(/Senha redefinida/)).toBeVisible();
  expect((await nova.request.get("/api/auth/me")).status()).toBe(401); // sessão antiga encerrada

  // o administrador não pode se desativar nem trocar a própria senha por aqui
  await admin.locator("tr", { hasText: ADMIN.username }).getByRole("button", { name: "Desativar" }).click();
  await expect(admin.locator(".alert[role=alert]")).toContainText(/não pode desativar/);
  const self = await (await admin.request.get("/api/auth/me")).json();
  expect((await admin.request.patch("/api/admin/users", { data: { id: self.id, password: "uma-senha-longa-123" } })).status()).toBe(400);

  // remover com confirmação
  await linha.getByRole("button", { name: "Remover" }).click();
  await admin.getByRole("dialog").getByRole("button", { name: "Remover", exact: true }).click();
  await expect(admin.getByText("Usuário removido.")).toBeVisible();
  await expect(admin.locator("tr", { hasText: email })).toHaveCount(0);
});

test("auditoria registra as ações administrativas", async ({ browser }) => {
  const admin = await login(browser, ADMIN);
  await admin.goto("/admin/auditoria");
  await expect(admin.getByRole("heading", { name: "Auditoria" })).toBeVisible();
  await expect(admin.locator("tbody tr").first()).toBeVisible();
  await expect(admin.locator("tbody").getByText("user.create").first()).toBeVisible();
  await expect(admin).toHaveTitle(/Auditoria · Administração · SuportHub/);
});

test("conteúdo: supervisor edita etapas mas não links nem domínios; administrador edita tudo", async ({ browser }) => {
  const admin = await login(browser, ADMIN);
  const login_ = "supervisor.painel@intelite.local";
  const senha = "supervisor-senha-123";
  expect((await admin.request.post("/api/admin/users", { data: { name: "Supervisor Painel", username: login_, password: senha, role: "SUPERVISOR" } })).status()).toBe(200);
  const sup = await login(browser, { username: login_, password: senha });

  // senha provisória: a API de administração bloqueia até trocar; a página leva a "Minha conta"
  expect((await sup.request.get("/api/admin/atualizacao/steps")).status()).toBe(403);
  await sup.goto("/admin/atualizacao/conteudo");
  await expect(sup).toHaveURL(/\/conta/);
  await sup.getByLabel("Senha atual").fill(senha);
  await sup.getByLabel(/^Nova senha/).fill("supervisor-definitiva-9876");
  await sup.getByLabel("Repita a nova senha").fill("supervisor-definitiva-9876");
  await sup.getByRole("button", { name: "Salvar" }).click();
  await expect(sup.getByText("Senha alterada.")).toBeVisible();

  await sup.goto("/admin/atualizacao/conteudo");
  await expect(sup.getByRole("heading", { name: "Conteúdo do tutorial" })).toBeVisible();
  await expect(sup.getByText(/só o administrador altera/)).toBeVisible();
  await expect(sup.getByLabel("Links (um por linha)")).toBeDisabled();
  await expect(sup.getByLabel("Domínios autorizados (um por linha)")).toBeDisabled();
  expect((await sup.request.put("/api/admin/atualizacao/settings", { data: { links: ["is.gd/x"] } })).status()).toBe(403);

  // etapas continuam editáveis (e salvam com feedback)
  await sup.locator("details").first().locator("summary").click();
  await sup.locator("details").first().getByRole("button", { name: "Salvar", exact: true }).click();
  await expect(sup.getByText(/salvo\./)).toBeVisible();

  await admin.goto("/admin/atualizacao/conteudo");
  await expect(admin.getByLabel("Links (um por linha)")).toBeEnabled();
  await expect(admin.getByText(/só o administrador altera/)).toHaveCount(0);

  // limpeza
  const lista = await (await admin.request.get("/api/admin/users")).json();
  const alvo = (lista.users ?? lista).find((u: { username: string }) => u.username === login_);
  expect((await admin.request.delete(`/api/admin/users?id=${alvo.id}`)).status()).toBe(200);
});

test("minha conta: confirmação diferente e senha curta para administrador são recusadas", async ({ browser }) => {
  const admin = await login(browser, ADMIN);
  await admin.goto("/conta");
  await admin.getByLabel("Senha atual").fill(ADMIN.password);
  await admin.getByLabel(/^Nova senha/).fill("outra-senha-longa-1");
  await admin.getByLabel("Repita a nova senha").fill("diferente-da-outra-1");
  await admin.getByRole("button", { name: "Salvar" }).click();
  await expect(admin.getByText(/confirmação da nova senha não confere/)).toBeVisible();

  await admin.getByLabel("Repita a nova senha").fill("curta1234");
  await admin.getByLabel(/^Nova senha/).fill("curta1234"); // 9 caracteres: administrador exige 10
  await admin.getByRole("button", { name: "Salvar" }).click();
  await expect(admin.getByText(/pelo menos 10 caracteres/)).toBeVisible();
});
