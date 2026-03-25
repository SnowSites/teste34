# Deploy final com domínio próprio

## 1. Build local
```bash
npm install
npm run build
```

## 2. Publicar no Firebase
```bash
firebase login
firebase use testesite-4f796
firebase deploy --only hosting,database
```

## 3. Conectar domínio próprio
No Firebase Console:
1. Hosting
2. Add custom domain
3. Informe seu domínio
4. Crie os registros DNS pedidos pelo Firebase
5. Aguarde a emissão do SSL

## 4. Boas práticas já preparadas neste projeto
- `firebase.json` com cache para CSS/JS e imagens
- `cleanUrls` habilitado
- arquivos de desenvolvimento ignorados no deploy
- `database.rules.json` pronto para publicar

## 5. Checklist final
- publique as regras do Realtime Database
- confirme `tag: "admin"` no usuário administrador
- teste login, painel admin, dossiês e histórico
- só depois aponte o domínio definitivo
