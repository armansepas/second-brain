---
type: howto
status: draft
sources: ["[[src 2026-11-30 git docs]]"]
created: 2026-11-30
updated: 2026-11-30
verified:
review_after: 2027-05-30
generated_by: "claude-opus-5-5 · high · Claude Code (T3 Code)"
levels: [junior, mid]
aliases: [SSH keys for Git, ~/.ssh/config, ssh config Host alias, multiple GitHub accounts, IdentitiesOnly, ssh-keygen ed25519, core.sshCommand, includeIf]
tags: [git, ssh, security]
---

# Git SSH Authentication

> [!abstract] In one breath
> Git over SSH runs `ssh <user>@<host>` (OpenSSH, *no topic yet*) and lets SSH prove who you are with a **key pair**: the private key stays on your machine and the public key is registered on GitHub. Since GitHub's SSH user is always `git`, **the key you offer *is* your account**. For several accounts on one host, give each a `Host` alias in `~/.ssh/config` with its own `IdentityFile` and `IdentitiesOnly yes`, and use the alias in the remote URL.

## The story

You have a personal GitHub account (GitHub, *no topic yet*) (this vault is cloned as `git@sepas-github:<you>/second-brain.git`) and a work account that owns the job board.
Both live on `github.com`, and both push as user `git`. Without config, SSH offers whichever key it finds first, so a push to the work repo can authenticate as your *personal* account, which has no access to it.

## The picture

```mermaid
sequenceDiagram
  participant G as git push
  participant S as ssh
  participant C as ~/.ssh/config
  participant H as github.com
  G->>S: ssh git@work-github "git-receive-pack 'acme/job-board.git'"
  S->>C: look up Host work-github
  C-->>S: HostName github.com, User git, IdentityFile id_ed25519_work, IdentitiesOnly yes
  S->>H: connect to github.com, offer ONLY id_ed25519_work
  H-->>S: key matches the work account
  S-->>G: authenticated channel, push proceeds
```
*Git never knows about accounts. It passes the URL's host to SSH, and SSH's config turns the alias into a real host plus one specific key.*[^1][^2]

## How it works

### 1. One key pair per account
"a single key pair uniquely identifies a user. Therefore, to use multiple accounts, it's necessary to create a key pair for each account."[^3]
```sh
ssh-keygen -t ed25519 -C "ada@acme.example" -f ~/.ssh/id_ed25519_work    # -f: a custom name, don't overwrite id_ed25519
```
GitHub recommends Ed25519 (`ssh-keygen -t ed25519 -C "your_email@example.com"`) and RSA 4096 only for legacy systems.[^4] Add the **`.pub`** file to the account's SSH keys on GitHub. Never share the private key.

### 2. What Git actually runs
Git's SSH URLs come in two spellings: `ssh://[user@]host/path` and the scp-like `[user@]host:path`, which "is only recognized if there are no slashes before the first colon".[^5]
A stand-in `ssh` script (via `GIT_SSH_COMMAND`) printed what Git passes to SSH (real output):
```sh
$ git ls-remote git@sepas-github:someone/second-brain.git
ssh called with: git@sepas-github git-upload-pack 'someone/second-brain.git'
$ git ls-remote ssh://git@work-github/acme/job-board.git
ssh called with: git@work-github git-upload-pack '/acme/job-board.git'
```
So the host part (`sepas-github`, `work-github`) goes straight to SSH. That's the hook for aliases.

### 3. `~/.ssh/config`: Host aliases
- `Host` "Restricts the following declarations (up to the next Host or Match keyword) to be only for those hosts that match one of the patterns".[^2]
- `HostName` "Specifies the real host name to log into. This can be used to specify nicknames or abbreviations for hosts."[^2]
- `IdentitiesOnly yes`: use only the configured key, "even if ssh-agent(1) … offers more identities."[^2]

**In the job board** (`~/.ssh/config`; it "must have strict permissions: read/write for the user, and not writable by others", so `chmod 600`):[^2]
```sshconfig
# Personal account: this vault, side projects
Host sepas-github
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519_personal
    IdentitiesOnly yes

# Work account: the job board
Host work-github
    HostName github.com
    User git
    IdentityFile ~/.ssh/id_ed25519_work
    IdentitiesOnly yes

# Defaults for everything else go LAST: the first value found wins
Host *
    AddKeysToAgent yes
```
"for each configuration directive, the first specified value will be used", so "more host-specific declarations should be given near the beginning of the file, and general defaults at the end."[^2]

### 4. Check what SSH will do: `ssh -G`
`ssh -G <host>` prints the final config for a host without connecting (real output against the file above):
```sh
$ ssh -G work-github | grep -E '^(hostname|user|identityfile|identitiesonly) '
user git
hostname github.com
identitiesonly yes
identityfile ~/.ssh/id_ed25519_work
$ ssh -G github.com | grep -E '^(identityfile|identitiesonly) '    # no alias: the default key list
identitiesonly no
identityfile ~/.ssh/id_rsa
identityfile ~/.ssh/id_ecdsa
identityfile ~/.ssh/id_ecdsa_sk
identityfile ~/.ssh/id_ed25519
identityfile ~/.ssh/id_ed25519_sk
identityfile ~/.ssh/id_mldsa44_ed25519
```
That default list, ending in `id_mldsa44_ed25519`, is the one documented for OpenSSH 10.6.[^2] Then confirm the account: `ssh -T git@work-github` should answer "Hi USERNAME! You've successfully authenticated, but GitHub does not provide shell access."[^4]

> [!warning] Why `IdentitiesOnly yes` matters
> Without it, "any identities represented by the authentication agent will be used" too.[^2] If the agent holds your personal key, SSH may offer it first, GitHub accepts it, and you're the wrong account. Also, multiple `IdentityFile` lines *add up* instead of overriding, unlike other directives.[^2]

### 5. Point the remote at the alias
```sh
git clone git@work-github:acme/job-board.git                         # new clone
git remote set-url origin git@work-github:acme/job-board.git         # existing clone
```
> [!warning] Typo in the official FAQ
> gitfaq's example reads `git remote set-url git@example_author:org1/project1.git`, missing the remote name.[^3] It needs `origin` (or your remote's name) before the URL.

### 6. Optional: automate per folder
**Rewrite URLs** so copied GitHub links use the alias. Real: with this set, `git remote add work https://github.com/acme/job-board.git` resolved to `git@work-github:acme/job-board.git`.
```sh
git config --global url."git@work-github:acme/".insteadOf "https://github.com/acme/"
```
**Per-folder identity** with `includeIf "gitdir:…"`: the include applies "If the location of the .git directory matches the pattern".[^6] In `~/.gitconfig`:
```gitconfig
[user]
    email = ada@personal.example
[includeIf "gitdir:~/work/"]
    path = ~/.gitconfig-work      # only for repos under ~/work/
```
and in `~/.gitconfig-work`:
```gitconfig
[user]
    email = ada@acme.example
[core]
    sshCommand = ssh -i ~/.ssh/id_ed25519_work -o IdentitiesOnly=yes
```
`core.sshCommand` makes "`git fetch` and `git push` … use the specified command instead of `ssh`".[^6] Real: a repo under `work/` reported `ada@acme.example` and the work `sshCommand`; one under `personal/` reported the personal email and no `sshCommand`.

| Approach | Pros | Cons |
|---|---|---|
| Host alias in `~/.ssh/config` | works for `ssh -T` too; explicit in every URL | you must use the alias in URLs |
| `includeIf` + `core.sshCommand` | plain `github.com` URLs work; also sets the right email | depends on folder layout |

### 7. Host keys and debugging
On first connect SSH asks you to confirm GitHub's host key fingerprint, then stores it in `~/.ssh/known_hosts`. The default `StrictHostKeyChecking ask` adds new keys only after you confirm and "will refuse to connect to hosts whose host key has changed."[^2] Compare the fingerprint with GitHub's published list.[^4]
When something fails: `GIT_SSH_COMMAND="ssh -v" git fetch` shows which keys were offered.

## Check yourself

> [!question]- Why can a push to a work repo be refused when the URL is right?
> SSH may have authenticated with your personal key (GitHub's user is always `git`, so the key decides the account), and that account can't see the repo.

> [!question]- Your `Host *` block is at the top and sets `IdentityFile ~/.ssh/id_ed25519`. What goes wrong?
> `IdentityFile` adds up, so that key is offered for every host, before the alias's key. Put `Host *` last and use `IdentitiesOnly yes`.

> [!question]- How do you check which key an alias will use, without connecting?
> `ssh -G <alias>` and read `identityfile` / `identitiesonly`.

> [!ai] Verified (2026-11-30, OpenSSH_10.6p2, git 2.56.1)
> Run against a scratch config file (`ssh -F <file> -G …`, never the real `~/.ssh`): the resolved `hostname`/`user`/`identityfile`/`identitiesonly` for both aliases and the default key list for `github.com`. A fake `GIT_SSH_COMMAND` captured what Git sends to SSH for both URL forms; `insteadOf` and `includeIf` + `core.sshCommand` were checked with `GIT_CONFIG_GLOBAL` pointing at scratch files. No connection to GitHub was made, so `ssh -T` output is quoted from GitHub's docs.

## Related

[[Git Remotes]] · [[Git Workflows and Commit Messages]] · [[_Auth Concepts|Auth Concepts]]

[^1]: [[src 2026-11-30 git docs]]: urls (SSH transport) and the `GIT_SSH_COMMAND` capture above
[^2]: [[src 2026-11-30 git docs]]: OpenSSH ssh_config(5): Description, Host, Hostname, IdentityFile, IdentitiesOnly, StrictHostKeyChecking, Files
[^3]: [[src 2026-11-30 git docs]]: gitfaq(7), multiple accounts with SSH
[^4]: [[src 2026-11-30 git docs]]: GitHub docs, Generating a new SSH key; Testing your SSH connection
[^5]: [[src 2026-11-30 git docs]]: git URLs (scp-like syntax)
[^6]: [[src 2026-11-30 git docs]]: git-config(1), `includeIf` `gitdir`, and `core.sshCommand`

> [!lesson-nav] Git · 13 of 13
> [[Git Workflows and Commit Messages|← Previous]] · [[_Git|Topic map]] · [[_Code Quality|Next → Code Quality]]
