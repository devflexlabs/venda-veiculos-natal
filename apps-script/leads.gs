/**
 * Recebe os leads da landing page (rota /api/lead) e grava uma linha por submissão na aba "Leads".
 * Instalação: ver docs/leads-planilha.md no projeto da landing page.
 *
 * Corpo esperado (JSON): { segredo: string, cabecalho: string[], linha: (string|number)[] }
 * Resposta (JSON): { ok: true } ou { ok: false, erro: string }
 */
var ABA = 'Leads';

function doPost(e) {
  var dados;
  try {
    dados = JSON.parse(e.postData.contents);
  } catch (erro) {
    return responder({ ok: false, erro: 'json' });
  }

  var segredo = PropertiesService.getScriptProperties().getProperty('SEGREDO');
  if (!segredo || dados.segredo !== segredo) return responder({ ok: false, erro: 'segredo' });
  if (!Array.isArray(dados.linha) || !Array.isArray(dados.cabecalho)) return responder({ ok: false, erro: 'formato' });

  var trava = LockService.getScriptLock();
  try {
    trava.waitLock(10000);
  } catch (erro) {
    return responder({ ok: false, erro: 'ocupado' });
  }
  try {
    var planilha = SpreadsheetApp.getActiveSpreadsheet();
    var aba = planilha.getSheetByName(ABA) || planilha.insertSheet(ABA);
    if (aba.getLastRow() === 0) {
      aba.appendRow(dados.cabecalho);
      aba.setFrozenRows(1);
    }
    aba.appendRow(dados.linha);
    return responder({ ok: true });
  } finally {
    trava.releaseLock();
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
