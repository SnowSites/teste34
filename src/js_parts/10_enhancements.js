const notificationSort = (items) => items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

const renderNotifications = () => {
    if (!els.notificationsList) return;
    const items = notificationSort([...(currentNotifications || [])]);
    const unread = items.filter(item => !item.read).length;

    if (els.notificationsBadge) {
        els.notificationsBadge.style.display = unread ? 'inline-flex' : 'none';
        els.notificationsBadge.textContent = String(unread);
    }

    if (!items.length) {
        els.notificationsList.innerHTML = '<p>Nenhuma notificação.</p>';
        return;
    }

    els.notificationsList.innerHTML = items.map(item => `
        <article class="notification-item ${item.read ? '' : 'unread'}">
            <strong>${item.title || 'Atualização do sistema'}</strong>
            <p>${item.message || ''}</p>
            <div class="notification-meta">${new Date(item.createdAt || Date.now()).toLocaleString('pt-BR')} • ${item.type || 'geral'}</div>
        </article>
    `).join('');
};

const listenUserNotifications = (uid) => {
    if (!uid) return;
    if (notificationsUnsubscribe) notificationsUnsubscribe();
    notificationsUnsubscribe = onValue(ref(db, `notifications/${uid}`), (snapshot) => {
        currentNotifications = [];
        if (snapshot.exists()) {
            snapshot.forEach(child => currentNotifications.push({ id: child.key, ...child.val() }));
        }
        renderNotifications();
    }, () => {
        currentNotifications = [];
        renderNotifications();
    });
};

const toggleNotificationsDrawer = (force = null) => {
    if (!els.notificationsDrawer) return;
    const shouldOpen = force === null ? els.notificationsDrawer.style.display === 'none' : !!force;
    els.notificationsDrawer.style.display = shouldOpen ? 'block' : 'none';
};

const markNotificationsRead = async () => {
    if (!currentUser || !currentNotifications.length) return;
    const updates = {};
    currentNotifications.forEach(item => {
        if (!item.read) updates[`notifications/${currentUser.uid}/${item.id}/read`] = true;
    });
    if (!Object.keys(updates).length) return;
    await update(ref(db), updates).catch((error) => showToast(`Erro ao marcar notificações: ${error.message}`, 'error'));
};

const openProfileModal = () => {
    if (!currentUser) return;
    const profile = currentUserData || {};
    els.profileDisplayName.value = profile.displayName || currentUser.displayName || '';
    els.profilePhotoURL.value = profile.photoURL || '';
    els.profileEmail.value = profile.email || currentUser.email || '';
    els.profileTag.value = displayUserTag(profile.tag);
    els.profilePhotoPreview.src = profile.photoURL || 'assets/img/logo-dark.png';
    els.profileOverlay.style.display = 'block';
    els.profileModal.style.display = 'block';
};

const closeProfileModal = () => {
    els.profileOverlay.style.display = 'none';
    els.profileModal.style.display = 'none';
};

const saveProfileModal = async () => {
    if (!currentUser) return;
    const displayName = els.profileDisplayName.value.trim() || currentUser.displayName || 'Sem nome';
    const photoURL = els.profilePhotoURL.value.trim();
    const patch = { displayName, photoURL, email: currentUser.email || currentUserData?.email || '' };
    setButtonLoading(els.saveProfileBtn, true);
    try {
        await update(ref(db, `usuarios/${currentUser.uid}`), patch);
        await update(ref(db, `onlineStatus/${currentUser.uid}`), {
            displayName,
            tag: displayUserTag(currentUserData?.tag),
            lastActive: Date.now()
        });
        if (currentUser.displayName !== displayName || (photoURL && currentUser.photoURL !== photoURL)) {
            await updateProfile(currentUser, { displayName, photoURL }).catch(() => null);
        }
        currentUserData = { ...(currentUserData || {}), ...patch };
        if (els.userStatus && currentUser && currentUser.displayName?.toLowerCase() !== 'snow') {
            els.userStatus.textContent = `${displayName} (${displayUserTag(currentUserData.tag)})`;
        }
        showToast('Perfil salvo com sucesso.', 'success');
        closeProfileModal();
    } catch (error) {
        showToast(`Erro ao salvar perfil: ${error.message}`, 'error');
    } finally {
        setButtonLoading(els.saveProfileBtn, false);
    }
};

const syncProfilePhotoPreview = () => {
    if (!els.profilePhotoPreview) return;
    const value = els.profilePhotoURL.value.trim();
    els.profilePhotoPreview.src = value || 'assets/img/logo-dark.png';
};

const maybeOpenDeployCard = () => {
    const hash = String(location.hash || '').toLowerCase();
    if (hash === '#deploy') {
        els.deployCard.style.display = 'block';
        toggleView('main');
    }
};

if (els.notificationsBtn) {
    els.notificationsBtn.onclick = () => toggleNotificationsDrawer();
}
if (els.closeNotificationsBtn) {
    els.closeNotificationsBtn.onclick = () => toggleNotificationsDrawer(false);
}
if (els.markNotificationsReadBtn) {
    els.markNotificationsReadBtn.onclick = async () => {
        await markNotificationsRead();
        showToast('Notificações marcadas como lidas.', 'success');
    };
}
if (els.profileBtn) els.profileBtn.onclick = openProfileModal;
if (els.userStatus) els.userStatus.onclick = openProfileModal;
if (els.closeProfileBtn) els.closeProfileBtn.onclick = closeProfileModal;
if (els.profileOverlay) els.profileOverlay.onclick = closeProfileModal;
if (els.saveProfileBtn) els.saveProfileBtn.onclick = saveProfileModal;
if (els.profilePhotoURL) els.profilePhotoURL.addEventListener('input', syncProfilePhotoPreview);
if (els.closeDeployCardBtn) els.closeDeployCardBtn.onclick = () => { els.deployCard.style.display = 'none'; history.replaceState(null, '', location.pathname); };

window.addEventListener('hashchange', maybeOpenDeployCard, { passive: true });
maybeOpenDeployCard();
