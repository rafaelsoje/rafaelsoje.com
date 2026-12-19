---
title: "Proteção Ativa para Authelia no Core Upstream do Fail2ban: Arquitetura do Filtro e Otimização de Regex"
date: "2026-12-18"
excerpt: "Os bastidores técnicos do Pull Request #4259 aceito no repositório oficial do Fail2ban: arquitetura de detecção, suporte dual a logs em texto e JSON estruturado, controle negativo em testes unitários e otimização de regex contra backtracking."
category: "DevSecOps & Linux"
tags: ["Fail2ban", "Authelia", "Linux", "Open Source", "DevSecOps", "Regex"]
author: "Rafael Soje"
readTime: "9 min de leitura"
references:
  - "Fail2ban Official Repository: Pull Request #4259 (https://github.com/fail2ban/fail2ban/pull/4259)"
  - "Fail2ban Issue #4005: Feature request - Authelia filter (https://github.com/fail2ban/fail2ban/issues/4005)"
  - "Authelia Authentication Portal (https://www.authelia.com)"
---

Em infraestruturas modernas autohospedadas, o **Authelia** consolidou-se como uma das principais soluções open source para autenticação multifator (2FA/MFA) e Single Sign-On (SSO) na frente de proxies reversos como Nginx, Traefik e Caddy.

Apesar da sua adoção crescente em ambientes corporativos e homelabs, o **Fail2ban** ainda não contava com um filtro e uma jail nativos para o Authelia — uma demanda antiga da comunidade registrada na Issue [#4005](https://github.com/fail2ban/fail2ban/issues/4005).

Este artigo detalha a arquitetura do filtro oficial que desenvolvi e integrei ao core upstream do Fail2ban como autor do **Pull Request #4259** (revisado e mesclado na branch `master` pelo mantenedor principal Serg G. Brester), cobrindo o fluxo completo de detecção, suporte dual de logs, prevenção de *catastrophic backtracking*, testes unitários e os bastidores do CI.

---

## 1. Fluxo de Proteção em Produção

Quando um atacante tenta força bruta contra o portal do Authelia, o Fail2ban atua de forma assíncrona sobre os eventos de falha registrados pelo serviço, aplicando o banimento na camada de rede antes que novas tentativas sobrecarreguem o provedor de identidade (LDAP, banco local ou TOTP):

```text
[Atacante] ---> [Nginx / Traefik] ---> [Authelia SSO/2FA]
                                              |
                                              v (Falha 1FA / TOTP / Duo / WebAuthn)
                                    [authelia.log (Text ou JSON)]
                                              |
                                              v
                                    [Fail2ban: filter.d/authelia.conf]
                                              |
                                              v (maxretry atingido)
                                    [Banimento IP: nftables / iptables / Cloudflare]
```

---

## 2. Suporte Dual de Logs e Métodos de Autenticação

O Authelia suporta dois formatos distintos de saída de logs em produção, e o filtro precisava cobrir ambos sem duplicar configurações de jail:

- **Formato padrão chave-valor (`logtype = file`):**
  ```text
  time="2026-10-30T01:12:04Z" level=error msg="Unsuccessful 1FA authentication attempt by user 'admin'" method=POST path=/api/firstfactor remote_ip=203.0.113.45
  ```
- **Formato estruturado JSON (`logtype = json`):**
  ```json
  {"level":"error","msg":"Unsuccessful TOTP authentication attempt by user 'admin'","remote_ip":"203.0.113.45","time":"2026-10-30T01:12:08Z"}
  ```

Além disso, falhas podem ocorrer em diferentes etapas do fluxo (`1FA`, `TOTP`, `Duo` e `WebAuthn`). Para tratar todos esses casos de forma uniforme, o filtro `config/filter.d/authelia.conf` utiliza a diretiva `logtype` com duas seções dedicadas (`[lt_file]` e `[lt_json]`):

```ini
[Definition]
logtype = file

failregex = <lt_<logtype>/failregex>
datepattern = <lt_<logtype>/datepattern>
ignoreregex =

journalmatch = _SYSTEMD_UNIT=authelia.service
```

O padrão `Unsuccessful \S+ authentication attempt by user '<F-USER>(?:[^\\']|\\.)*</F-USER>'` captura dinamicamente o usuário alvo via `<F-USER>` e o IP de origem via `<ADDR>`.

---

## 3. Otimização de Regex Contra Backtracking

Durante a revisão técnica do PR #4259, o mantenedor principal do Fail2ban (`sebres`) aplicou uma otimização importante no token `grp` (responsável por ignorar campos intermediários opcionais antes de `msg` e `remote_ip`), além de remover o bloco `[INCLUDES]` redundante:

```ini
[lt_file]
datepattern = {^LN-BEG}time="{DATE}"\s+
grp = (?:(?!msg|remote_ip)\w+=("(?:[^\\"]|\\.)*"|\S+)\s+)*
failregex = ^\s*%(grp)smsg="Unsuccessful \S+ authentication attempt by user '<F-USER>(?:[^\\']|\\.)*</F-USER>'[^"]*" %(grp)sremote_ip=<ADDR>

[lt_json]
datepattern = "time":"{DATE}"
grp = (?:"(?!msg|remote_ip)\w+":("(?:[^\\"]|\\.)*"|\S+),\s*)*
failregex = ^{%(grp)s"msg":"Unsuccessful \S+ authentication attempt by user '<F-USER>(?:[^\\']|\\.)*</F-USER>'[^"]*",%(grp)s"remote_ip":"<ADDR>"
            ^{%(grp)s"remote_ip":"<ADDR>",%(grp)s"msg":"Unsuccessful \S+ authentication attempt by user '<F-USER>(?:[^\\']|\\.)*</F-USER>'[^"]*"
```

### Por que o *negative lookahead* `(?!msg|remote_ip)` importa?
Sem o *negative lookahead*, a repetição `grp` tentaria consumir pares chave-valor de forma gulosa e só recuaria (*backtrack*) ao perceber que consumiu `msg=` ou `remote_ip=`. Em servidores com alto volume de logs, isso desperdiça ciclos de CPU e pode causar degradação em entradas malformadas.

Com `(?!msg|remote_ip)`, o motor de regex descarta imediatamente qualquer tentativa de casar esses dois tokens dentro de `grp`, tornando a avaliação linear e previsível.

---

## 4. Jail Oficial e Ativação em JSON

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

## 5. Testes Unitários, Controle Negativo e Bastidores do CI

Todo filtro aceito no core do Fail2ban precisa comprovar que **bloqueia ataques reais** e **nunca gera falsos positivos** em autenticações legítimas.

Na suíte `fail2ban/tests/files/logs/authelia`, foram incluídos:
- Casos positivos em texto (`1FA` LDAP, `TOTP` e `Duo` com IPv6).
- Casos positivos em JSON (`filterOptions: [{"logtype": "json"}]`) para `1FA`, `TOTP` e `WebAuthn`.
- Casos de controle negativo (`# failJSON: { "match": false }`) para autenticações bem-sucedidas em ambos os formatos.

Durante a esteira de integração contínua no GitHub Actions, os jobs de Python 3.8 e 3.9 falharam inicialmente por uma mudança externa nos runners do Ubuntu 26.04. Após o rebase sobre a correção do upstream (`fefc62a`), toda a matriz completa de **10 jobs** (Python 3.8 até 3.15, PyPy 3.11 e Codespell) e os 102 testes locais de amostras passaram com 100% de aprovação antes do merge definitivo na branch `master`.
