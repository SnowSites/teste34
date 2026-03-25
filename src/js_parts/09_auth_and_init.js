const handleAuthAction = (isLogin, creds) => {
    const email = creds.username.trim() + "@ha.com";
    const password = creds.password;
    const displayName = creds.username.trim();

    if ((isLogin && (!email || password.length < 6)) || (!isLogin && (!displayName || password.length < 6))) {
        showToast("Verifique os campos. A senha precisa ter no mínimo 6 caracteres.", "error");
        return;
    }

    const actionBtn = isLogin ? els.loginBtn : els.registerUserBtn;
    setButtonLoading(actionBtn, true);

    if (isLogin) {
        signInWithEmailAndPassword(auth, email, password)
            .catch((error) => {
                const code = error.code;
                let msg = `Erro: ${code}`;
                if (code === 'auth/invalid-credential') msg = "Usuário ou senha incorretos.";
                else if (code === 'auth/too-many-requests') msg = "Muitas tentativas de acesso. Aguarde alguns minutos e tente novamente.";
                showToast(msg, "error");
            })
            .finally(() => setButtonLoading(actionBtn, false));
    } else {
        createUserWithEmailAndPassword(auth, email, password)
            .then(userCredential => {
                const user = userCredential.user;
                return updateProfile(user, { displayName: displayName })
                    .then(() => {
                        const userRef = ref(db, `usuarios/${user.uid}`);
                        const newUserProfile = {
                            displayName: displayName,
                            email: user.email,
                            tag: 'visitante',
                            role: 'user'
                        };
                        return update(userRef, newUserProfile); 
                    });
            })
            .catch((error) => {
                const code = error.code;
                const msg = code === 'auth/email-already-in-use' ? "Nome de usuário já existe." : `Erro: ${code}`;
                showToast(msg, "error");
            })
            .finally(() => setButtonLoading(actionBtn, false));
    }
};

const authAction = (isLogin) => handleAuthAction(isLogin, {username: els.username.value, password: els.password.value});

els.loginBtn.onclick = () => authAction(true);
els.registerUserBtn.onclick = () => authAction(false);
els.logoutBtn.onclick = () => signOut(auth);
els.password.addEventListener('keydown', (e) => { if(e.key === 'Enter') authAction(true); });

if (els.togglePasswordBtn) {
    els.togglePasswordBtn.onclick = () => {
        const isHidden = els.password.type === 'password';
        els.password.type = isHidden ? 'text' : 'password';
        els.togglePasswordBtn.textContent = isHidden ? '🙈' : '👁️';
    };
}

els.forgotPasswordLink.onclick = async () => {
    const username = prompt("Digite seu nome de usuário para solicitar a redefinição de senha:");
    if (!username) return;

    const normalizedUsername = username.toLowerCase().trim();
    if (!normalizedUsername) {
        showToast("Informe um nome de usuário válido.", "error");
        return;
    }

    const userEmail = `${normalizedUsername}@ha.com`;

    sendPasswordResetEmail(auth, userEmail)
        .then(() => {
            alert("Se existir uma conta com esse usuário, o e-mail de redefinição foi enviado.");
            showToast("Solicitação de redefinição enviada!", "success");
        })
        .catch((error) => {
            const code = error.code;
            const msg = code === 'auth/user-not-found'
                ? "Usuário não encontrado."
                : code === 'auth/too-many-requests'
                    ? "Muitas solicitações de redefinição. Aguarde alguns minutos e tente novamente."
                    : `Erro: ${code}`;
            showToast(msg, "error");
        });
};


const configurarInterfacePorTag = (tag, role = 'user') => {
  const normalizedTag = displayUserTag(tag);
  const normalizedRole = normalizeUserRole(role, normalizedTag);
  const tagUpper = normalizedRole === 'admin' ? 'ADMIN' : normalizedTag.toUpperCase();
  
  const userStatusEl = els.userStatus;
  if (currentUser && userStatusEl) {
      
      if (currentUser.displayName.toLowerCase() === 'snow') {
          userStatusEl.style.display = 'none';
      } else {
          userStatusEl.textContent = `${currentUser.displayName} (${normalizedTag})`;
          userStatusEl.className = 'user-status-display';
          if (tagUpper === 'ADMIN') {
              userStatusEl.classList.add('tag-admin');
          } else if (tagUpper === 'HELLS') {
              userStatusEl.classList.add('tag-hells');
          } else {
              userStatusEl.classList.add('tag-visitante');
          }
          userStatusEl.style.display = 'block';
      }
  }

  if (tagUpper === 'ADMIN' || userCan('manageUsers')) {
    els.clearHistoryBtn.style.display = 'inline-block';
    els.adminPanelBtn.style.display = 'inline-block';
  } else {
    els.clearHistoryBtn.style.display = 'none';
    els.adminPanelBtn.style.display = 'none';
  }
  
  if (tagUpper === 'ADMIN' || tagUpper === 'HELLS' || userCan('manageDossies')) {
      els.investigacaoBtn.style.display = 'block';
  } else {
      els.investigacaoBtn.style.display = 'none';
  }

  if (els.profileBtn) els.profileBtn.style.display = currentUser ? 'inline-block' : 'none';
  if (els.notificationsBtn) els.notificationsBtn.style.display = currentUser ? 'inline-block' : 'none';
  
  if (tagUpper !== 'ADMIN' && !userCan('manageUsers')) {
      els.adminPanel.style.display = 'none';
  }
};


let vendasListener = null; 

onAuthStateChanged(auth, (user) => {
    if (user) {
        currentUser = user; 
        const userRef = ref(db, `usuarios/${user.uid}`);
        
        // Inicia os listeners globais
        monitorOnlineStatus();
        listenCatalogConfig();
        
        listenUserNotifications(user.uid);

        onValue(userRef, (snapshot) => {
            if (snapshot.exists()) {
                currentUserData = snapshot.val() || {};
                const normalizedTag = displayUserTag(currentUserData.tag);
                const normalizedRole = normalizeUserRole(currentUserData.role, normalizedTag);
                const profilePatch = {};

                if (currentUser.displayName && currentUser.displayName !== currentUserData.displayName) {
                    profilePatch.displayName = currentUser.displayName;
                }
                if (currentUser.email && currentUser.email !== currentUserData.email) {
                    profilePatch.email = currentUser.email;
                }
                if (displayUserTag(currentUserData.tag) !== normalizedTag) {
                    profilePatch.tag = normalizedTag;
                }
                if (normalizeUserRole(currentUserData.role, currentUserData.tag) !== normalizedRole) {
                    profilePatch.role = normalizedRole;
                }

                if (Object.keys(profilePatch).length) {
                    update(userRef, profilePatch).catch((e) => console.warn('Falha ao normalizar perfil do usuário:', e.message));
                }

                currentUserData = { ...currentUserData, ...profilePatch, tag: normalizedTag, role: normalizedRole };
                updateUserActivity();
            } else {
                const newUserProfile = {
                    displayName: user.displayName,
                    email: user.email,
                    tag: 'visitante',
                    role: 'user'
                };
                update(userRef, newUserProfile);
                currentUserData = newUserProfile;
                updateUserActivity(); 
            }
            
            configurarInterfacePorTag(currentUserData.tag, currentUserData.role);
             
            if(vendasListener) vendasListener(); 
            
            let vendasRef;
            const userTagUpper = displayUserTag(currentUserData.tag).toUpperCase();

            if (userTagUpper === 'ADMIN' || userTagUpper === 'HELLS') {
                vendasRef = ref(db, 'vendas');
            } else {
                vendasRef = query(ref(db, 'vendas'), orderByChild('registradoPorId'), equalTo(currentUser.uid));
            }

            vendasListener = onValue(vendasRef, (vendasSnapshot) => {
                vendas = [];
                vendasSnapshot.forEach((child) => {
                    vendas.push({ id: child.key, ...child.val() });
                });
                if (els.historyCard.style.display !== 'none') {
                    displaySalesHistory(vendas);
                }
            }, (error) => {
                console.error("Erro ao carregar vendas: ", error);
                if(error.code !== "PERMISSION_DENIED") {
                    showToast("Erro de permissão ao carregar histórico.", "error");
                }
            });
        }, (error) => {
            console.error("Erro ao ler dados do usuário:", error);
            showToast("Erro fatal ao ler permissões do usuário.", "error");
            configurarInterfacePorTag('visitante', 'user'); 
        });

        els.authScreen.style.display = 'none';
        toggleView('main');

    } else {
        currentUser = null;
        currentUserData = null;
        vendaOriginalCliente = null; 
        vendaOriginalOrganizacao = null; 
        if (vendasListener) vendasListener(); 
        vendas = []; 
        
        els.authScreen.style.display = 'block';
        els.mainCard.style.display = 'none';
        els.historyCard.style.display = 'none';
        els.adminPanel.style.display = 'none'; 
        els.dossierCard.style.display = 'none';
        if(els.userStatus) els.userStatus.style.display = 'none';
        if(els.investigacaoBtn) els.investigacaoBtn.style.display = 'none';
        if(els.profileBtn) els.profileBtn.style.display = 'none';
        if(els.notificationsBtn) els.notificationsBtn.style.display = 'none';
        if (els.notificationsDrawer) els.notificationsDrawer.style.display = 'none';
        if (notificationsUnsubscribe) { notificationsUnsubscribe(); notificationsUnsubscribe = null; }
        currentNotifications = [];
        renderNotifications();
    }
});

// --- Inicialização da UI ---
const savedTheme = localStorage.getItem('theme') || 'light';
if(savedTheme === 'dark') {
    document.body.classList.add('dark');
}
updateLogoAndThemeButton(savedTheme === 'dark');

if (localStorage.getItem('hasVisited')) {
    els.welcomeScreen.style.display = 'none';
} else {
    els.welcomeScreen.classList.add('show');
    els.authScreen.style.display = 'none';
    els.mainCard.style.display = 'none';
}

els.enterBtn.onclick = () => {
    localStorage.setItem('hasVisited', 'true');
    els.welcomeScreen.classList.add('hidden');
    setTimeout(() => {
        els.welcomeScreen.style.display = 'none';
    }, 500);
};

