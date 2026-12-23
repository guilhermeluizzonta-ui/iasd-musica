// Acesso por aparelho aprovado: o app de verdade conversando com o drive/biblioteca.gs de verdade (planilha e e-mail falsos).
// Uso (na raiz): npm run build:web; cd www && python3 -m http.server 8765   (deixe rodando)
//                cd testes/acesso && npm i playwright && node testar.js
const fs = require('fs'), path = require('path'), vm = require('vm');
const { chromium } = require('playwright');
const SHOTS = process.env.SHOTS || '';
let ok = 0, falhas = 0; const conf = (c, n) => { if (c) { ok++; console.log('OK   ', n); } else { falhas++; console.log('FALHA', n); } };

/* ---------- Google falso: planilha em memória, propriedades, trava e e-mails ---------- */
const COLS = 10; let linhas = null; const props = {}, emails = []; let semCota = false;
const intervalo = (r, c, nr = 1, nc = 1) => { const o = {
  setValues(v) { v.forEach((l, i) => l.forEach((x, j) => { linhas[r - 1 + i] = linhas[r - 1 + i] || Array(COLS).fill(''); linhas[r - 1 + i][c - 1 + j] = x; })); return o; },
  setValue(x) { linhas[r - 1][c - 1] = x; return o; }, setFontWeight: () => o, setDataValidation: () => o, setNumberFormat: () => o }; return o; };
const abaFalsa = { setName() {}, setFrozenRows() {}, appendRow(l) { linhas.push(l.slice()); }, getRange: (r, c, nr, nc) => typeof r === 'string' ? intervalo(1, 1) : intervalo(r, c, nr, nc), getDataRange: () => ({ getValues: () => linhas.map(l => l.slice()) }) };
const validacao = { requireValueInList: () => validacao, setAllowInvalid: () => validacao, build: () => ({}) };
const vazio = { hasNext: () => false };
const gs = vm.createContext({
  console: { error() {} }, Date, Logger: { log() {} },
  PropertiesService: { getScriptProperties: () => ({ getProperty: k => props[k] || null, setProperty: (k, v) => { props[k] = v; }, deleteProperty: k => { delete props[k]; } }) },
  SpreadsheetApp: { create: () => { linhas = []; return { getSheets: () => [abaFalsa], getId: () => 'PLAN' }; }, openById: () => ({ getSheetByName: () => abaFalsa }), newDataValidation: () => validacao, flush() {} },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  MailApp: { sendEmail: (para, assunto, corpo) => { if (semCota) throw new Error('cota'); emails.push({ para, assunto, corpo }); }, getRemainingDailyQuota: () => 100 },
  Session: { getEffectiveUser: () => ({ getEmail: () => 'dono@teste.org' }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
  DriveApp: { getFolderById: id => ({ getId: () => id, getName: () => 'Pasta', getFolders: () => vazio, getFiles: () => vazio }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => t }) }
});
vm.runInContext(fs.readFileSync(path.join(__dirname, '../../drive/biblioteca.gs'), 'utf8'), gs);
const chama = p => JSON.parse(gs.doGet({ parameter: Object.assign({ chave: 'iasd-jgs-central-musica' }, p) }));
const cod = n => 'AAAA-BBBB-CCCC-DDDD-' + String(n).padStart(4, '0');

(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 412, height: 860 } });
  let fora = false;
  await ctx.route('https://script.google.com/**', r => fora ? r.abort() : r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: gs.doGet({ parameter: Object.fromEntries(new URL(r.request().url()).searchParams) }) }));
  const pg = await ctx.newPage(); const erros = []; pg.on('pageerror', e => erros.push(e.message));
  const foto = async n => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const abre = async () => { await pg.goto('http://localhost:8765/index.html'); await pg.waitForTimeout(700); };
  const vis = s => pg.isVisible(s), txt = s => pg.textContent(s);
  const manda = async (nome, email) => { await pg.fill('#s-name', nome); await pg.fill('#s-email', email); await pg.click('#s-send'); await pg.waitForTimeout(400); };
  const verifica = async () => { await pg.click('#ac-retry'); await pg.waitForTimeout(600); };

  await abre();
  conf(await vis('#v-login') && /ativada no script/.test(await txt('#ac-msg')) && !(await vis('#app')), 'script sem planilha: explica e não abre o app');
  gs.prepararAcesso();
  conf(linhas.length === 1 && linhas[0][0] === 'Situação', 'prepararAcesso cria a planilha com o cabeçalho');
  await verifica();
  conf(await vis('#v-signup') && !(await vis('#app')), 'aparelho novo: mostra Pedir acesso');
  conf(!(await pg.$('input[type=password]')) && !(await pg.$('[data-role]')) && !(await pg.$('[data-login-role]')), 'sem senha, sem Modo de teste e sem troca de papel');
  await foto('1-pedir');
  await manda('Ana', 'ana@teste.org');
  conf(/pelo menos um grupo/.test(await txt('#s-err')) && linhas.length === 1, 'sem grupo: avisa e não envia');
  await pg.click('[data-group="Coral"]'); await manda('=Ana', 'ana@teste.org');
  conf(await vis('#v-login') && /Aguardando/.test(await txt('#ac-title')), 'depois do pedido: Aguardando liberação');
  await foto('2-aguardando');
  conf(linhas.length === 2 && linhas[1][0] === 'Pendente' && linhas[1][1] === 'Músico' && linhas[1][2] === 'Ana', 'planilha: linha Pendente, papel Músico, sem fórmula no nome');
  conf(emails.length === 1 && emails[0].para === 'dono@teste.org' && /ana@teste\.org/.test(emails[0].corpo) && /spreadsheets\/d\/PLAN/.test(emails[0].corpo), 'e-mail para o dono com os dados e o endereço da planilha');
  conf(linhas[1][7].startsWith(await txt('#ac-code-v')), 'o código na tela é o começo do código da planilha');

  await pg.evaluate(() => { localStorage.setItem('pauta-mao-livre.v2', JSON.stringify({ musicas: [{ id: 'm1', titulo: 'Minha', dono: 'ana@teste.org' }, { id: 'm2', titulo: 'De outro', dono: 'x@teste.org' }] })); });
  await pg.click('#ac-fix'); await manda('Ana Souza', 'ana.souza@teste.org');
  conf(linhas.length === 2 && linhas[1][3] === 'ana.souza@teste.org' && emails.length === 1, 'corrigir os dados muda a mesma linha, sem outro e-mail');
  const donos = await pg.evaluate(() => JSON.parse(localStorage.getItem('pauta-mao-livre.v2')).musicas.map(m => m.dono).join());
  conf(donos === 'ana.souza@teste.org,x@teste.org', 'as partituras da pessoa acompanham o e-mail corrigido; as dos outros não');

  linhas[1][0] = 'Aprovado'; await verifica();
  conf(await vis('#app') && await pg.evaluate("db.role === 'musico' && podeEditarPauta(db.scores.find(s => s.pautaId === 'm1')) && !podeEditarPauta(db.scores.find(s => s.pautaId === 'm2'))"), 'aprovado como Músico: entra e edita só as próprias partituras');
  await pg.waitForTimeout(600); await pg.evaluate('tour.on && tourEnd(true)');
  linhas[1][1] = 'Editor'; await pg.evaluate('acessoConfere()'); await pg.waitForTimeout(500);
  conf(await pg.evaluate("db.role === 'editor'") && (await txt('#role-pill')) === 'Editor', 'papel trocado na planilha chega ao app aberto');
  await foto('3-dentro');
  fora = true; await abre();
  conf(await vis('#app') && !(await vis('#v-login')), 'sem internet: aparelho aprovado abre');
  fora = false; linhas[1][0] = 'Bloqueado'; await abre();
  conf(/bloqueado/i.test(await txt('#ac-title')) && !(await vis('#app')), 'bloqueado na planilha: fecha ao conectar');
  await foto('4-bloqueado');
  fora = true; await abre();
  conf(!(await vis('#app')) && await vis('#ac-retry'), 'bloqueado: continua fechado sem internet');
  fora = false; linhas[1][0] = 'Aprovado'; await abre();
  conf(await vis('#app'), 'aprovado de novo: volta a abrir');
  const c = linhas[1][7];
  await ctx.newPage().then(async p2 => { await p2.addInitScript(c => { if (!sessionStorage.ok) { localStorage.clear(); localStorage.setItem('repertorio.aparelho', c); sessionStorage.ok = 1; } }, c); await p2.goto('http://localhost:8765/index.html'); await p2.waitForTimeout(700);
    conf(await p2.isVisible('#app') && await p2.evaluate("db.user.email === 'ana.souza@teste.org' && db.role === 'editor'"), 'reinstalado (mesmo código): entra direto, sem novo pedido'); });

  // o script sozinho
  conf(chama({ acao: 'lista', raiz: 'cifras' }).arvore, 'sem exigir: versões antigas do app ainda leem a biblioteca');
  gs.exigirAparelho();
  conf(chama({ acao: 'lista', raiz: 'cifras' }).erro === 'aparelho' && chama({ acao: 'arquivo', id: 'x', ap: cod(1) }).erro === 'aparelho', 'exigindo: recusa quem não está aprovado');
  conf(chama({ acao: 'lista', raiz: 'cifras', ap: c }).arvore, 'exigindo: aparelho aprovado lê a biblioteca');
  linhas[1][0] = ''; conf(chama({ acao: 'lista', raiz: 'cifras', ap: c }).erro === 'aparelho', 'situação em branco não libera'); linhas[1][0] = 'Aprovado';
  const r = chama({ acao: 'entrar', ap: c, nome: 'Outro', email: 'o@o.oo' });
  conf(r.nome === 'Ana Souza' && linhas[1][2] === 'Ana Souza', 'depois de aprovado, o app não muda mais os dados da planilha');
  conf(chama({ acao: 'entrar', ap: 'qualquer', nome: 'X', email: 'x@x.xx' }).erro === 'codigo', 'código inválido é recusado');
  semCota = true; conf(chama({ acao: 'entrar', ap: cod(2), nome: 'Bia', email: 'b@b.bb' }).estado === 'pendente' && linhas.length === 3, 'sem cota de e-mail: o pedido entra na planilha mesmo assim'); semCota = false;
  for (let i = 10; i < 80; i++) chama({ acao: 'entrar', ap: cod(i), nome: 'N', email: 'n@n.nn' });
  conf(linhas.filter(l => l[0] === 'Pendente').length === 60, 'pedidos em massa param em 60 pendentes');
  conf(!erros.length, 'sem erros' + (erros.length ? ': ' + erros.join(' | ') : ''));
  console.log(`\n${ok} de ${ok + falhas}`); await b.close(); process.exit(falhas ? 1 : 0);
})();
