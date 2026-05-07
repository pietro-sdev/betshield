# BetShield

Extensão para Chrome e Edge (Manifest V3) que bloqueia sites de apostas e jogos de azar no navegador, criada para ajudar quem quer se proteger contra recaídas e manter o foco.

## O que é

O BetShield é um bloqueador focado especificamente em casas de apostas, cassinos online e sites de jogos de azar. Diferente de bloqueadores genéricos, ele combina três camadas de proteção e uma trava antirrecaída por cronômetro progressivo, que dificulta desligar a proteção por impulso.

Tudo roda 100% local no navegador. Nada é enviado para servidores externos.

## Funcionalidades

### Bloqueio em três camadas
- **Lista pré-configurada** com as principais casas de apostas do Brasil (bet365, betano, pixbet, blaze, stake, sportingbet, betfair, superbet, kto, novibet, esportes da sorte, entre outras).
- **Lista personalizada** editável pelo usuário, com suporte a subdomínios.
- **Modo estrito** que bloqueia domínios contendo termos como `bet`, `aposta`, `casino`, `slot`, `poker`, `roleta`, `blackjack`, `sportsbook` — com whitelist de sites confiáveis (Google, GitHub, YouTube, Wikipedia etc.) para evitar falsos positivos em pesquisas e navegação comum.

### Trava antirrecaída
- Para desativar a proteção, é obrigatório iniciar um cronômetro e aguardar até o final.
- O tempo de espera é **progressivo**: cada vez que a proteção é reativada, o próximo tempo necessário para desativar aumenta. Quanto mais tentativas de burlar, mais difícil fica.
- O estado do cronômetro persiste mesmo se o navegador for fechado.

### Experiência
- Página de bloqueio personalizada mostrando a URL barrada e o estado atual do cronômetro.
- Popup de status com indicação clara de proteção ATIVADA/DESATIVADA.
- Tela de opções para gerenciar domínios extras e alternar o modo estrito.
- Configurações sincronizadas entre dispositivos via `chrome.storage.sync`.

## Como instalar (modo desenvolvedor)

1. Abra `chrome://extensions` (ou `edge://extensions`).
2. Ative o **Modo do desenvolvedor**.
3. Clique em **Carregar sem compactação**.
4. Selecione esta pasta do projeto.
5. Acesse **Detalhes** da extensão e depois **Opções** para ajustar a lista personalizada e o modo estrito.

## Stack técnica

- Manifest V3, JavaScript puro (sem frameworks), service worker como background.
- APIs `declarativeNetRequest`, `storage`, `tabs`, `webNavigation`.
- Zero rastreamento, zero servidor externo, zero coleta de dados.

## Limitações

- Nenhuma extensão de navegador garante 100% de bloqueio: novos domínios surgem o tempo todo e a lista precisa de manutenção.
- Para uma cobertura mais robusta, combine o BetShield com:
  - DNS com filtro (NextDNS, OpenDNS, Cloudflare Family);
  - bloqueio no roteador;
  - controle parental do sistema operacional.

## Estrutura do projeto

```
betshield/
├── manifest.json
├── data/
│   └── default-blocklist.json    # regras estáticas de bloqueio
├── src/
│   ├── background.js             # service worker (lógica de bloqueio)
│   ├── popup.html / popup.js     # popup de status
│   ├── options.html / options.js # tela de configurações
│   └── blocked.html / blocked.js # página de bloqueio
└── docs/
    ├── privacy-policy.md
    └── webstore-listing.md
```

## Privacidade

O BetShield não coleta, vende ou compartilha dados. Todas as configurações ficam armazenadas no próprio navegador. Veja `docs/privacy-policy.md` para detalhes.
