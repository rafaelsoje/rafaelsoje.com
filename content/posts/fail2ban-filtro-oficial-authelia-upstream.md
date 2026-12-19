---
title: "Proteção Ativa para Authelia no Core Upstream do Fail2ban: Arquitetura do Filtro e Otimização de Regex"
date: "2026-12-18"
excerpt: "Os bastidores técnicos do Pull Request #4259 aceito no repositório oficial do Fail2ban: suporte dual a logs em texto e JSON estruturado, controle negativo em testes unitários e otimização de regex contra backtracking."
category: "DevSecOps & Linux"
tags: ["Fail2ban", "Authelia", "Linux", "Open Source", "DevSecOps", "Regex"]
author: "Rafael Soje"
readTime: "7 min de leitura"
references:
  - "Fail2ban Official Repository: Pull Request #4259 (https://github.com/fail2ban/fail2ban/pull/4259)"
  - "Fail2ban Issue #4005: Feature request - Authelia filter (https://github.com/fail2ban/fail2ban/issues/4005)"
  - "Authelia Authentication Portal (https://www.authelia.com)"
---

Em infraestruturas modernas autohospedadas, o **Authelia** consolidou-se como uma das principais soluções open source para autenticação multifator (2FA/MFA) e Single Sign-On (SSO) na frente de proxies reversos como Nginx e Traefik.

Apesar da sua adoção crescente, o **Fail2ban** ainda não contava com um filtro e uma jail nativos para o Authelia — uma demanda antiga da comunidade registrada na Issue [#4005](https://github.com/fail2ban/fail2ban/issues/4005).

Este artigo detalha a arquitetura do filtro oficial que desenvolvi e integrei ao core upstream do Fail2ban através do **Pull Request #4259** (revisado e mesclado pelo mantenedor principal Serg G. Brester), cobrindo suporte dual de logs, prevenção de *catastrophic backtracking* e testes automatizados.

---

## 1. O Desafio: Dois Formatos de Log e Múltiplos Métodos de Autenticação

O Authelia suporta dois formatos distintos de saída de logs em produção:
- **Formato padrão chave-valor (`logtype = file`):** linhas de texto estruturadas com `time="..." level=error msg="..." remote_ip=...`.
- **Formato JSON (`logtype = json`):** objetos JSON emitidos quando `log.format: json` está habilitado.

Além disso, falhas de autenticação podem ocorrer em diferentes etapas do fluxo:
- `1FA` (usuário e senha / LDAP)
- `TOTP` (aplicativos autenticadores)
- `Duo` (notificação push)
- `WebAuthn` (chaves de segurança FIDO2 / Passkeys)

Para cobrir todos esses cenários sem multiplicar regras, o filtro `config/filter.d/authelia.conf` utiliza a diretiva `logtype` com duas seções dedicadas (`[lt_file]` e `[lt_json]`), capturando o usuário via `<F-USER>` e o endereço de origem via `<ADDR>`.

---

## 2. Otimização de Regex Contra Backtracking

Durante a revisão técnica do PR #4259, o mantenedor principal do Fail2ban (`sebres`) aplicou uma otimização importante no padrão `grp` (responsável por ignorar campos intermediários opcionais antes de `msg` e `remote_ip`):

```ini
[lt_file]
datepattern = {^LN-BEG}time="{DATE}"\s+
grp = (?:(?!msg|remote_ip)\w+=("(?:[^\\"]|\\.)*"|\S+)\s+)*
failregex = ^\s*%(grp)smsg="Unsuccessful \S+ authentication attempt by user '<F-USER>(?:[^\\']|\\.)*</F-USER>'[^"]*" %(grp)sremote_ip=<ADDR>
```

### Por que o *negative lookahead* `(?!msg|remote_ip)` importa?
Sem o *negative lookahead*, a repetição `grp` tentaria consumir pares chave-valor de forma gulosa e só recuaria (*backtrack*) ao perceber que consumiu `msg=` ou `remote_ip=`. Em servidores com alto volume de logs, isso desperdiça ciclos de CPU.

Com `(?!msg|remote_ip)`, o motor de regex descarta imediatamente qualquer tentativa de casar esses dois tokens dentro de `grp`, tornando a avaliação linear e previsível.

---

## 3. Jail Oficial e Modo JSON

Em `config/jail.conf`, a jail padrão já vem pronta para uso com portas `http,https,9091` e caminho padrão `/var/log/authelia/authelia.log`:

```ini
[authelia]
enabled  = false
port     = http,https,9091
logpath  = /var/log/authelia/authelia.log
```

Para ambientes configurados com logs em JSON, basta ativar o parâmetro `logtype=json` no `jail.local`:

```ini
[authelia]
enabled = true
filter  = authelia[logtype=json]
```

---

## 4. Testes Automatizados e Controle Negativo

Todo filtro aceito no core do Fail2ban precisa comprovar que **bloqueia ataques reais** e **nunca gera falsos positivos** em autenticações legítimas.

Na suíte `fail2ban/tests/files/logs/authelia`, foram incluídos:
- Casos positivos em texto (1FA LDAP, TOTP e Duo com IPv6).
- Casos positivos em JSON (`filterOptions: [{"logtype": "json"}]`) para 1FA, TOTP e WebAuthn.
- Casos de controle negativo (`# failJSON: { "match": false }`) para autenticações bem-sucedidas em ambos os formatos.

Toda a matriz de testes do Fail2ban (102 testes de amostras + matriz de CI em Python 3.8 a 3.15 e PyPy 3.11) passou com 100% de aprovação antes do merge na branch `master`.
