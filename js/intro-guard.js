try {
    if (sessionStorage.getItem('apex_f1_intro_seen') === '1') {
      document.documentElement.classList.add('intro-seen');
    }
  } catch {
    // Ignora se sessionStorage estiver bloqueado
  }