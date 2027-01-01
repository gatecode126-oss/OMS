// User text used as a search pattern must match literally (no ReDoS, no `.*`)
export const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
