# BetShield - Textos para Chrome Web Store

## Nome da extensao

BetShield - Bloqueador de Casas de Apostas

## Descricao curta

Bloqueie sites de aposta com regras personalizadas, pagina de bloqueio e trava por cronometro para desativacao.

## Descricao longa

O BetShield ajuda voce a manter foco e bem-estar digital bloqueando sites de apostas esportivas e jogos de azar no navegador.

### Principais recursos

- Bloqueio de dominios conhecidos de apostas.
- Modo estrito para bloquear dominios e URLs com termos relacionados a apostas.
- Lista personalizada de dominios (voce adiciona os sites que quiser bloquear).
- Pagina personalizada de bloqueio.
- Trava com cronometro para desativar a protecao.
- Tempo progressivo: cada reativacao aumenta o tempo necessario para desativar novamente.

### Como funciona

O BetShield intercepta navegacoes para dominios identificados como apostas e redireciona para uma tela de bloqueio. Regras adicionais podem ser aplicadas com base em dominio e padroes de URL.

### Permissoes e motivo de uso

- `declarativeNetRequest`: aplicar regras de bloqueio de rede.
- `storage`: salvar configuracoes do usuario (lista de dominios, modo estrito e estado do cronometro).
- `tabs` e `webNavigation`: detectar navegacao principal e redirecionar para a pagina de bloqueio.
- `host_permissions: <all_urls>`: necessario para inspecionar e bloquear navegacoes em qualquer site potencialmente relacionado a apostas.

### Privacidade

O BetShield nao vende dados pessoais e nao compartilha dados com terceiros. As configuracoes sao armazenadas no armazenamento do navegador (sync/local conforme configurado pelo Chrome).

Leia a politica de privacidade completa: use o texto de `docs/privacy-policy.md` e publique em uma URL publica.

## Categoria sugerida

Produtividade

## Tags sugeridas

bloqueador, apostas, foco, produtividade, bem-estar digital, anti gambling

## Observacao para revisao

Esta extensao e voltada para autocontrole e bem-estar digital, com foco em bloqueio de conteudo de apostas.
