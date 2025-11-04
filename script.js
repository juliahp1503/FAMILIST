// script.js — FAMILIST atualizado
// Funções compartilhadas com animações e RN atualizada

// ------------------------ TOASTS ------------------------
function showToast(type = 'info', message = '', duration = 2800) {
  const container = document.getElementById('toast-container') || document.createElement('div');
  container.id = 'toast-container';
  if (!document.body.contains(container)) document.body.appendChild(container);

  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const prefix = type === 'success' ? '✅ ' : (type === 'error' ? '❌ ' : 'ℹ️ ');
  t.innerHTML = `<strong>${prefix}</strong> <span>${message}</span>`;
  container.appendChild(t);

  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => {
    t.classList.remove('show');
    setTimeout(() => { try { t.remove(); } catch {} }, 320);
  }, duration);
}

// ------------------------ AUTENTICAÇÃO ------------------------
function requireAuth() {
  const user = getUser();
  if (!user) {
    showToast('error', 'Você precisa estar logado. Redirecionando...');
    setTimeout(() => location.href = 'index.html', 800);
    throw 'Not authenticated';
  }
}

function getUser() {
  try { return JSON.parse(localStorage.getItem('app_user')); }
  catch (e) { return null; }
}

function logout() {
  localStorage.removeItem('app_user');
  localStorage.removeItem('current_list');
  showToast('info', 'Você saiu da conta.');
  setTimeout(() => location.href = 'index.html', 600);
}

// ------------------------ LISTA DE COMPRAS ------------------------
function getCurrentList() {
  return JSON.parse(localStorage.getItem('current_list') || '[]');
}

function saveCurrentList(list) {
  localStorage.setItem('current_list', JSON.stringify(list));
}

// ✅ Adiciona item à lista com verificação de conflito
function addToList(prod) {
  const user = getUser();
  if (!user) {
    showToast('error', 'Usuário não autenticado.');
    return;
  }

  const list = getCurrentList();

  // ⚠️ Validação: produto duplicado
  const conflito = list.find(i => i.name.toLowerCase() === prod.name.toLowerCase());
  if (conflito) {
    showToast('error', `⚠️ O item "${prod.name}" já está na sua lista!`);
    return;
  }

  // ✅ Adiciona item
  list.push(prod);
  saveCurrentList(list);
  showToast('success', `🛒 ${prod.name} adicionado à lista!`, 1700);
}

function removeFromList(idx) {
  const list = getCurrentList();
  if (idx >= 0 && idx < list.length) {
    const removed = list.splice(idx, 1)[0];
    saveCurrentList(list);
    showToast('info', `${removed.name} removido da lista`, 1400);
  }
}

function clearCurrentList() {
  localStorage.removeItem('current_list');
  showToast('info', 'Lista limpa', 1200);
}

// ------------------------ FINALIZAR COMPRA (com RN nova) ------------------------
function finalizePurchase() {
  const list = getCurrentList();
  if (!list.length) {
    showToast('error', 'Sua lista está vazia!');
    return;
  }

  const user = getUser();
  if (!user) {
    showToast('error', 'Usuário não autenticado!');
    return;
  }

  const history = JSON.parse(localStorage.getItem('purchase_history') || '[]');
  const today = new Date().toISOString().split('T')[0]; // pega só a data AAAA-MM-DD

  // 🧠 RN: impedir conflito de reserva duplicada no mesmo dia
  const sameDay = history.find(h => h.date.startsWith(today) && h.user === user.email);
  if (sameDay) {
    showToast('error', '⚠️ Você já possui uma reserva registrada hoje.');
    return;
  }

  // ✅ Se passou na RN, salva a compra
  const total = list.reduce((s, i) => s + (i.price * i.quantity), 0);
  history.push({ user: user.email, date: new Date().toISOString(), items: list, total });
  localStorage.setItem('purchase_history', JSON.stringify(history));
  clearCurrentList();
  showToast('success', '✅ Reserva finalizada com sucesso!');
}

// ------------------------ COMPARTILHAR LISTA ------------------------
function compartilharLista() {
  const lista = JSON.parse(localStorage.getItem("current_list")) || [];
  if (lista.length === 0) {
    showToast('error', 'Sua lista está vazia! 🛒');
    return;
  }

  const textoLista =
    "🛍️ *Minha Lista de Compras (FAMILIST)* 🧡\n\n" +
    lista.map((item, i) => `${i + 1}. ${item.name} - ${item.quantity || 1}`).join("\n") +
    "\n\nFeito com 🍊 FAMILIST!";

  if (navigator.share) {
    navigator.share({
      title: "Minha Lista de Compras - FAMILIST",
      text: textoLista
    })
      .then(() => showToast('success', 'Lista compartilhada com sucesso! 📤'))
      .catch(() => showToast('error', 'Não foi possível compartilhar.'));
  } else {
    navigator.clipboard.writeText(textoLista);
    showToast('success', 'Lista copiada para a área de transferência! 📋');
  }
}
