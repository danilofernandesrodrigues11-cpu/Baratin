# BARATIN — Sistema de Supermercado

Projeto inicial de frente de caixa e gestão para rodar localmente e publicar no GitHub.

## O que já está incluído

- Interface moderna, responsiva e centralizada.
- Tela de entrada com código do fiscal.
- Acesso de funcionário por código de barras/cartão.
- Cadastro de produtos com leitura pela câmera do celular.
- Cadastro de funcionários com leitura pela câmera do celular.
- Frente de caixa com leitura por câmera ou leitor USB que digita o código.
- Quantidades, total e seleção de pagamento pelo teclado.
- Tela de cliente em endereço separado: `?display=1`.
- Painel fiscal, produtos, funcionários, vendas e resumo financeiro.
- Atalhos: F1 (caixa), F5 (pagamento), F6 (finalizar), Esc (fechar janela).
- Salvamento local no navegador para demonstração.

## Requisitos

- Node.js 20 ou superior
- npm
- Navegador moderno
- Para leitor por câmera: acesso HTTPS (ou `localhost`) e permissão da câmera.

## Rodar no computador

1. Extraia o ZIP.
2. Abra a pasta `baratin` no VS Code.
3. Abra o terminal nessa pasta.
4. Execute:

```bash
npm install
npm run dev
```

5. Abra o endereço local mostrado no terminal (normalmente `http://localhost:5173`).

## Publicar no GitHub

1. Crie um repositório chamado `baratin`.
2. Envie todos os arquivos desta pasta para o repositório.
3. Para publicação automática, configure GitHub Actions ou conecte o repositório ao Vercel/Netlify.
4. Em hospedagem estática, configure o comando de build `npm run build` e a pasta de saída `dist`.
5. Configure as variáveis `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` somente se for integrar o Supabase.

> O GitHub Pages pode hospedar a interface estática, mas não fornece banco de dados nem servidor seguro para validar o código fiscal. Para uso multi-dispositivo com dados sincronizados, use um backend e banco de dados (por exemplo, Supabase) com políticas de segurança.

## Login de demonstração

- Código fiscal de demonstração: `09171018290`
- Funcionário inicial: Danilo Fernandes — código de cartão `10001`
- Fiscal inicial: Juliano Sampaio — código de cartão `10002` (o acesso fiscal principal é pelo código fiscal).

**Segurança:** estes dados são apenas para teste. O código fiscal aparece no frontend nesta versão demonstrativa. Não publique este projeto com o código real nem use para operação comercial antes de implementar autenticação no servidor. Troque o código por uma autenticação segura (hash/verificação server-side, limitação de tentativas, sessões e permissões). Não reutilize o código informado como senha de produção.

## Leitor de código de barras

- Celular: abra o site em HTTPS, permita câmera e use o botão de leitura.
- Leitor USB/Bluetooth: a maioria funciona como teclado; clique no campo de código, faça a leitura e pressione Enter se necessário.
- Para cadastrar produto: Fiscal → Produtos e estoque → Novo produto → botão do leitor.
- Para cadastrar funcionário: Fiscal → Funcionários → Novo funcionário → botão do leitor.
- Para entrar como funcionário: tela inicial → Ler cartão/código de barras.

## Tela do cliente

No computador do caixa, abra o endereço do sistema com `?display=1`, por exemplo:

`https://seu-site.com/?display=1`

A tela mostra a lista e o total da compra que estiver na memória daquela aba. Para sincronizar em dois dispositivos físicos diferentes, é necessário implementar a camada realtime do backend; esta versão inicial demonstra a tela e a estrutura de interface, mas ainda não sincroniza dados entre aparelhos.

## Limitações importantes antes de operar um supermercado

Esta é uma base funcional de protótipo, não um PDV fiscal pronto para uso comercial:

- Vendas e cadastros ficam no armazenamento local do navegador; não são compartilhados automaticamente entre aparelhos.
- A tela de cliente só compartilha o estado da mesma sessão/aba nesta versão.
- Não emite NFC-e/NF-e oficial. Emissão exige integração com provedor fiscal, certificado digital, credenciamento e regras tributárias.
- Não faz transações reais de cartão ou PIX.
- Gaveta de dinheiro e impressora térmica dependem de hardware e integração.
- Lucro exibido é estimativa bruta (preço de venda menos custo), não lucro líquido tributário.
- Cancelamento fiscal e estorno precisam respeitar regras e prazos aplicáveis.

O arquivo `supabase/schema.sql` é um ponto de partida para o banco de dados. Antes de conectar, implemente autenticação e políticas RLS. Nunca coloque a chave `service_role` no frontend.
