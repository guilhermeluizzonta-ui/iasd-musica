/**
 * Ponte entre o app IASD Música e o Google Drive do ministério (Google Apps Script).
 *
 * O app pede:
 *   ?acao=lista&raiz=cifras|partituras&chave=...   → árvore de pastas e arquivos (nome, tamanho, data da última mudança)
 *   ?acao=arquivo&id=<id do arquivo>&chave=...       → o arquivo: texto (cifras .txt) ou base64 (PDF)
 *   ?acao=entrar&ap=<código do aparelho>&chave=...   → situação do aparelho na planilha (com nome, email...: registra o pedido)
 *
 * Roda com a conta do dono (Guilherme): as pastas NÃO precisam ficar públicas.
 * Só entrega arquivos que estão dentro das duas pastas abaixo; nada mais do Drive fica acessível.
 * Nas pastas da biblioteca só lê. A única coisa que grava é a planilha de aparelhos (criada por prepararAcesso).
 *
 * Como publicar: veja docs/BIBLIOTECA.md e docs/ACESSO.md
 */
const RAIZES = {
  cifras: '138AHx3Q5C7u4vWVbRBTFKRMQ9fCOweZx',      // App de Cifras - Projeto › Cifras
  partituras: '1Yb9-UwOB75I82CNnoqwy-H7N8OQoDXwP'   // App de Cifras - Projeto › Partituras
};
const CHAVE = 'iasd-jgs-central-musica';   // a mesma do app (BIB_CHAVE em src/app.html)
const CACHE_SEG = 300;                      // a lista fica 5 min em cache; "Sincronizar" no app pede uma nova (novo=1)

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.chave !== CHAVE) return saida({ erro: 'chave' });
    if (p.acao === 'entrar') return saida(entrar(p));
    if (p.acao === 'ping') return saida({ ok: true, raizes: Object.keys(RAIZES), acesso: !!prop('PLANILHA'), exige: prop('EXIGIR') === 'sim' });
    if (prop('EXIGIR') === 'sim' && !liberado(p.ap)) return saida({ erro: 'aparelho' });
    if (p.acao === 'lista') return saida(lista(p.raiz, p.novo === '1'));
    if (p.acao === 'arquivo') return saida(arquivo(p.id));
    return saida({ erro: 'acao' });
  } catch (err) {
    return saida({ erro: String(err && err.message || err) });
  }
}

function lista(raiz, novo) {
  const id = RAIZES[raiz];
  if (!id) throw new Error('raiz');
  const cache = CacheService.getScriptCache(), k = 'lista-' + raiz;
  if (!novo) { const c = cache.get(k); if (c) return JSON.parse(c); }
  const res = { raiz: raiz, gerado: new Date().toISOString(), arvore: varre(DriveApp.getFolderById(id)) };
  try { cache.put(k, JSON.stringify(res), CACHE_SEG); } catch (e) { /* lista grande demais para o cache: segue sem */ }
  return res;
}

function varre(pasta) {
  const o = { id: pasta.getId(), nome: pasta.getName(), pastas: [], arquivos: [] };
  const ps = pasta.getFolders();
  while (ps.hasNext()) o.pastas.push(varre(ps.next()));
  const as = pasta.getFiles();
  while (as.hasNext()) {
    const a = as.next();
    if (a.isTrashed()) continue;
    o.arquivos.push({ id: a.getId(), nome: a.getName(), tam: a.getSize(), mod: a.getLastUpdated().getTime(), tipo: a.getMimeType() });
  }
  return o;
}

/* O arquivo está dentro de uma das pastas do app? (sobe pelas pastas-mãe até achar uma raiz) */
function dentro(arq) {
  const raizes = Object.keys(RAIZES).map(function (k) { return RAIZES[k]; });
  const fila = [], vistos = {};
  const it = arq.getParents(); while (it.hasNext()) fila.push(it.next());
  while (fila.length) {
    const f = fila.shift(), id = f.getId();
    if (raizes.indexOf(id) >= 0) return true;
    if (vistos[id]) continue; vistos[id] = true;
    const pp = f.getParents(); while (pp.hasNext()) fila.push(pp.next());
  }
  return false;
}

function arquivo(id) {
  const a = DriveApp.getFileById(id);
  if (!dentro(a)) throw new Error('fora');
  const tipo = a.getMimeType(), blob = a.getBlob();
  const base = { id: a.getId(), nome: a.getName(), tam: a.getSize(), mod: a.getLastUpdated().getTime(), tipo: tipo };
  if (/^text\//.test(tipo) || /\.(txt|cho|chordpro)$/i.test(a.getName())) base.texto = blob.getDataAsString('UTF-8');
  else base.b64 = Utilities.base64Encode(blob.getBytes());
  return base;
}

function saida(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* Rode esta função uma vez pelo editor do Apps Script (botão Executar) para dar a permissão de leitura do Drive. */
function autorizar() {
  Object.keys(RAIZES).forEach(function (k) { Logger.log(k + ': ' + DriveApp.getFolderById(RAIZES[k]).getName()); });
}

/* ---------- Acesso por aparelho aprovado ----------
   Cada aparelho que abre o app pela primeira vez vira uma linha "Pendente" na planilha, e o dono recebe um e-mail.
   O dono muda a Situação para Aprovado (e escolhe o Papel) na própria planilha. Passo a passo: docs/ACESSO.md */
const COLUNAS = ['Situação', 'Papel', 'Nome', 'E-mail', 'Grupos', 'Instrumento ou voz', 'Modelo do aparelho', 'Código do aparelho', 'Pedido em', 'Último acesso'];
const C = { situacao: 0, papel: 1, nome: 2, email: 3, grupos: 4, inst: 5, modelo: 6, codigo: 7, pedido: 8, acesso: 9 };
const MAX_PENDENTES = 60;   // protege a planilha e a cota de e-mails contra pedidos em massa

function prop(k) { return PropertiesService.getScriptProperties().getProperty(k); }

function aba() {
  const id = prop('PLANILHA');
  if (!id) throw new Error('semplanilha');
  const a = SpreadsheetApp.openById(id).getSheetByName('Aparelhos');
  if (!a) throw new Error('semplanilha');
  return a;
}

function codigoValido(c) { return /^[0-9A-F]{4}(-[0-9A-F]{4}){4}$/.test(String(c || '')); }

/* Linha do aparelho: { n: número da linha, v: valores } ou null */
function acha(linhas, codigo) {
  for (let i = 1; i < linhas.length; i++) if (String(linhas[i][C.codigo]).trim() === codigo) return { n: i + 1, v: linhas[i] };
  return null;
}

function situacao(v) {
  const s = String(v[C.situacao]).trim().toLowerCase();
  return s === 'aprovado' ? 'aprovado' : s === 'bloqueado' ? 'bloqueado' : 'pendente';
}

function liberado(codigo) {
  if (!codigoValido(codigo)) return false;
  const l = acha(aba().getDataRange().getValues(), codigo);
  return !!l && situacao(l.v) === 'aprovado';
}

/* Texto vindo do app: uma linha, tamanho limitado e sem virar fórmula na planilha */
function limpo(t, max) { return String(t || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/^[\s=+\-@']+/, '').trim().slice(0, max); }

function resposta(v) {
  return {
    ok: true, estado: situacao(v), papel: String(v[C.papel]).trim().toLowerCase() === 'editor' ? 'editor' : 'musico',
    nome: String(v[C.nome]), email: String(v[C.email]), grupos: String(v[C.grupos]), inst: String(v[C.inst])
  };
}

function entrar(p) {
  const codigo = String(p.ap || '');
  if (!codigoValido(codigo)) throw new Error('codigo');
  const nome = limpo(p.nome, 80), email = limpo(p.email, 120).toLowerCase();
  const pedido = !!nome && /^\S+@\S+\.\S+$/.test(email);
  const trava = LockService.getScriptLock(); trava.waitLock(20000);
  let novo = null, res;
  try {
    const a = aba(), linhas = a.getDataRange().getValues(), l = acha(linhas, codigo), agora = new Date();
    if (!l) {
      if (!pedido) return { ok: true, estado: 'novo' };
      if (linhas.slice(1).filter(function (v) { return String(v[C.codigo]).trim() && situacao(v) === 'pendente'; }).length >= MAX_PENDENTES) throw new Error('cheio');
      novo = ['Pendente', 'Músico', nome, email, limpo(p.grupos, 80), limpo(p.inst, 80), limpo(p.modelo, 80), codigo, agora, agora];
      a.appendRow(novo); SpreadsheetApp.flush();
      res = resposta(novo);
    } else {
      // quem ainda espera pode corrigir os próprios dados; depois de aprovado, só o dono muda, na planilha
      if (pedido && situacao(l.v) === 'pendente') {
        l.v[C.nome] = nome; l.v[C.email] = email; l.v[C.grupos] = limpo(p.grupos, 80); l.v[C.inst] = limpo(p.inst, 80);
        a.getRange(l.n, C.nome + 1, 1, 4).setValues([l.v.slice(C.nome, C.inst + 1)]);
      }
      const ult = l.v[C.acesso];
      if (!(ult instanceof Date) || agora - ult > 12 * 3600 * 1000) a.getRange(l.n, C.acesso + 1).setValue(agora);
      res = resposta(l.v);
    }
  } finally { trava.releaseLock(); }
  if (novo) avisa(novo);
  return res;
}

/* E-mail para o dono do script a cada aparelho novo. Se a cota do dia acabou, o pedido continua na planilha. */
function avisa(v) {
  try {
    MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'IASD Música: ' + v[C.nome] + ' pediu acesso',
      'Um aparelho novo pediu acesso ao app.\n\n' +
      'Nome: ' + v[C.nome] + '\nE-mail: ' + v[C.email] + '\nGrupos: ' + (v[C.grupos] || '-') + '\nInstrumento ou voz: ' + (v[C.inst] || '-') +
      '\nAparelho: ' + (v[C.modelo] || '-') + '\nCódigo: ' + v[C.codigo] +
      '\n\nPara liberar, abra a planilha, mude a Situação para Aprovado e confira o Papel:\n' +
      'https://docs.google.com/spreadsheets/d/' + prop('PLANILHA') + '/edit\n\nOs dados acima foram digitados por quem pediu. Só aprove se reconhecer a pessoa.');
  } catch (e) { console.error('E-mail não enviado: ' + e); }
}

/* Rode uma vez pelo editor: pede as permissões, cria a planilha privada e mostra o endereço dela no registro. */
function prepararAcesso() {
  autorizar();
  if (!prop('PLANILHA')) {
    const pl = SpreadsheetApp.create('IASD Música - Aparelhos'), a = pl.getSheets()[0];
    a.setName('Aparelhos');
    a.getRange(1, 1, 1, COLUNAS.length).setValues([COLUNAS]).setFontWeight('bold');
    a.setFrozenRows(1);
    const lista = function (op) { return SpreadsheetApp.newDataValidation().requireValueInList(op, true).setAllowInvalid(false).build(); };
    a.getRange('A2:A').setDataValidation(lista(['Pendente', 'Aprovado', 'Bloqueado']));
    a.getRange('B2:B').setDataValidation(lista(['Músico', 'Editor']));
    a.getRange('C2:H').setNumberFormat('@');
    a.getRange('I2:J').setNumberFormat('dd/MM/yyyy HH:mm');
    PropertiesService.getScriptProperties().setProperty('PLANILHA', pl.getId());
  }
  Logger.log('Planilha: https://docs.google.com/spreadsheets/d/' + prop('PLANILHA') + '/edit');
  Logger.log('E-mails de aviso vão para: ' + Session.getEffectiveUser().getEmail() + ' (restam hoje: ' + MailApp.getRemainingDailyQuota() + ')');
}

/* Só depois que todos estiverem na versão nova do app: a biblioteca passa a recusar aparelhos não aprovados (e as versões antigas). */
function exigirAparelho() { aba(); PropertiesService.getScriptProperties().setProperty('EXIGIR', 'sim'); Logger.log('Biblioteca só para aparelhos aprovados.'); }
function naoExigirAparelho() { PropertiesService.getScriptProperties().deleteProperty('EXIGIR'); Logger.log('Biblioteca aberta para todas as versões do app.'); }
