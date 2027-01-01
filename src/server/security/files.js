import env from '../config/env.js';

const BLOCKED = /(^|[\\/])\.env(\.|$)|\.(env|pem|key|p12|pfx|kdbx|html?|xhtml|svg|m?js|exe|msi|bat|cmd|sh|ps1)$/i;
const BLOCKED_DATA = /^data:(text\/html|image\/svg|application\/(javascript|xhtml)|text\/javascript)/i;

export const assertSafeUpload = ({ name, fileName, type, fileUrl } = {}) => {
  const names = [name, fileName, type && `.${type}`];
  if (typeof fileUrl === 'string' && !fileUrl.startsWith('data:')) names.push(fileUrl.split('?')[0]);
  if (names.some(n => n && BLOCKED.test(n)) || BLOCKED_DATA.test(fileUrl || '')) {
    const err = new Error('This file type is not allowed.');
    err.statusCode = 400;
    throw err;
  }
};

// The server downloads fileUrl itself, so it may only point at our own storage
export const isStorageUrl = (url) => {
  if (String(url).startsWith('data:')) return true;
  try {
    const target = new URL(url);
    return target.protocol === 'https:' && target.host === new URL(env.imagekitUrlEndpoint).host;
  } catch {
    return false;
  }
};

export const inlineSafe = (contentType) => /^(image\/(png|jpe?g|gif|webp)|application\/pdf)/i.test(contentType);
