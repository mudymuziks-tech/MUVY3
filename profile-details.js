// PROFILE DETAILS: update only presentation/profile fields in the existing browser session.
(() => {
 const key='muvyLocalSession', form=document.getElementById('edit-profile-form'); if(!form)return;
 let store; try{localStorage.setItem('__muvy_storage_check__','1');localStorage.removeItem('__muvy_storage_check__');store=localStorage;}catch{store=sessionStorage;}
 const $=id=>document.getElementById(id), status=$('edit-profile-status');
 const read=()=>{try{return JSON.parse(localStorage.getItem(key)||'null')}catch{return null}};
 let session=window.MUVYAuth?.getSession()||read();
 if(!session?.email){window.location.replace('login.html');return;}
 const emailName=session.email.split('@')[0].replace(/[._-]+/g,' ');
 $('edit-name').value=session.name||emailName; $('edit-email').value=session.email;
 $('edit-phone').value=session.phone||''; $('edit-avatar-url').value=session.avatarUrl||session.profileImage||'';
 $('edit-profile-display-name').textContent=$('edit-name').value; $('edit-profile-display-email').textContent=session.email;
 form.addEventListener('submit',event=>{
  event.preventDefault(); if(!form.reportValidity())return;
  const name=$('edit-name').value.trim(), avatarUrl=$('edit-avatar-url').value.trim();
  if(!name){$('edit-name').setCustomValidity('Please enter a display name.');$('edit-name').reportValidity();$('edit-name').setCustomValidity('');return;}
  if(avatarUrl){try{const u=new URL(avatarUrl);if(!['http:','https:'].includes(u.protocol))throw Error();}catch{$('edit-avatar-url').setCustomValidity('Enter a valid http or https image URL.');$('edit-avatar-url').reportValidity();$('edit-avatar-url').setCustomValidity('');return;}}
  const updated={...session,name,phone:$('edit-phone').value.trim(),avatarUrl};
  try{store.setItem(key,JSON.stringify(updated));session=updated;$('edit-profile-display-name').textContent=name;window.MUVYAvatar?.renderAll(updated);status.textContent='Your profile details have been saved on this device.';status.dataset.state='success';}
  catch(error){console.error('Unable to save MUVY profile details:',error);status.textContent='Could not save changes. Check browser storage and try again.';status.dataset.state='error';}
 });
})();