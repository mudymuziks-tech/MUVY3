// ACCOUNT SETTINGS ROUTE GUARD: protect settings sub-pages without changing auth.js.
(() => {
 const allowed = ['profile-details.html','privacy-security.html','linked-accounts.html'];
 const current = window.location.pathname.split('/').pop().toLowerCase();
 if (allowed.includes(current) && !window.MUVYAuth?.getSession()) window.location.replace('login.html');
})();