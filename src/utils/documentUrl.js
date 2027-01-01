// A 5-minute link for one document, so the login token never appears in a URL
export const documentFileUrl = async (docId, download = false) => {
  const token = localStorage.getItem('saas_token') || sessionStorage.getItem('saas_token') || '';
  const base = `${window.API_URL || ''}/api/v1/documents/${docId}`;
  const res = await fetch(`${base}/file-ticket`, { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
  const ticket = (await res.json()).data?.token;
  if (!ticket) throw new Error('You do not have access to this file.');
  return `${base}/file?token=${ticket}${download ? '&download=true' : ''}`;
};
