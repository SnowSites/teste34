# Firebase pronto para este projeto

Este pacote já vem configurado para o projeto Firebase `testesite-4f796`.

## O que foi adicionado
- `firebase.json` para Firebase Hosting
- `.firebaserc` apontando para o projeto padrão
- `database.rules.json` com regras para Auth + Realtime Database
- `database.seed.json` com configuração inicial do catálogo e layout

## O que foi ajustado no site
- `index.html` agora aponta para `dist/style.css` e `dist/script.js`
- o fluxo de redefinição de senha foi simplificado para usar `usuario@ha.com`
- `dist/` foi rebuildado

## Como publicar no Firebase

### 1) Instalar a CLI
```bash
npm install -g firebase-tools
```

### 2) Fazer login
```bash
firebase login
```

### 3) Entrar na pasta do projeto
```bash
cd site_10-10_final_fixed
```

### 4) Subir as regras do Realtime Database
```bash
firebase deploy --only database
```

### 5) Subir o site no Firebase Hosting
```bash
firebase deploy --only hosting
```

## Como importar a base inicial
No Firebase Console, abra **Realtime Database** e importe o arquivo `database.seed.json` na raiz.

## Estrutura esperada do banco
- `usuarios/`
- `vendas/`
- `dossies/`
- `organizacoes/`
- `onlineStatus/`
- `config/catalog`
- `configuracoesGlobais/layout`

## Observações
- O app usa **Firebase Authentication** com e-mail/senha.
- O login continua baseado em nome de usuário, convertido internamente para `usuario@ha.com`.
- Para apagar o login de um usuário definitivamente, ainda será preciso remover o usuário em **Authentication** no console do Firebase.
