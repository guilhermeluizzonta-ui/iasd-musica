# Acesso por aparelho aprovado

Cada aparelho pede acesso uma vez. O pedido vira uma linha na planilha **IASD Música - Aparelhos**, privada, no Drive do
Guilherme, e ele recebe um e-mail. Ele aprova na planilha e escolhe o papel. Não há senha.
Tudo roda no mesmo Google Apps Script da biblioteca (`drive/biblioteca.gs`), de graça.

## Ativar (uma vez, antes de distribuir o APK novo)
1. Abra o projeto **IASD Música - Biblioteca** em <https://script.google.com>.
2. Troque todo o conteúdo de `Código.gs` pelo de `drive/biblioteca.gs` e salve.
3. No alto, escolha a função **prepararAcesso** e toque em **Executar**. O Google pede permissões novas (planilhas, enviar
   e-mail e ver o seu e-mail): **Revisar permissões › sua conta › Avançado › Acessar › Permitir**.
4. O endereço da planilha aparece no **Registro de execução**. Guarde esse endereço (ele também vai em cada e-mail).
5. **Implantar › Gerenciar implantações › ✏ › Versão: Nova versão › Implantar**. O endereço do script continua o mesmo.

Se o APK novo for instalado antes desses passos, ele mostra "A liberação de aparelhos ainda não foi ativada" e não abre.
O APK antigo continua funcionando.

## Liberar alguém
1. Chega o e-mail "IASD Música: Fulano pediu acesso". Confira se reconhece a pessoa.
2. Na planilha, mude **Situação** para **Aprovado** e confira o **Papel** (Músico ou Editor).
3. A pessoa toca em **Verificar de novo** (ou volta para o app).

Para tirar o acesso, mude para **Bloqueado**. Vale quando o aparelho se conectar à internet.
Não mude a ordem das colunas nem o Código do aparelho. O primeiro aparelho a aprovar é o seu, como Editor.

## Fechar a biblioteca do Drive (depois que todos atualizarem)
Execute **exigirAparelho** no editor do script. A partir daí, a biblioteca só atende aparelhos aprovados, e as versões
antigas do app deixam de sincronizar. Para voltar atrás, execute **naoExigirAparelho**.

## Como funciona
- **Código do aparelho:** o plugin `Aparelho` gera um código a partir do `ANDROID_ID`. Reinstalar mantém o código.
  Restaurar o aparelho de fábrica ou trocar a assinatura do APK muda o código, e é preciso aprovar de novo.
- **Sem internet:** depois de aprovado, o app abre com a última resposta (`db.acesso`). Ele confere de novo ao abrir e ao
  voltar para o app depois de 30 minutos.
- **Papel:** vem sempre da planilha (`db.role`).
- **Partituras:** o dono é o e-mail do pedido. Mudar o e-mail na planilha não muda o dono das partituras no aparelho.
- **Limites:** 60 pedidos pendentes ao mesmo tempo e a cota diária de e-mails do Google. Sem cota, o pedido entra só na planilha.
- **O que não protege:** os dados já salvos no aparelho e um APK alterado por alguém com conhecimento técnico.

## Teste
`cd testes/acesso && node testar.js` (o app e o `biblioteca.gs` de verdade, com planilha e e-mail falsos; servidor em `www/` na porta 8765).
