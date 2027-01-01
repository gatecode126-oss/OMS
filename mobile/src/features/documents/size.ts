/** Sizes are stored as strings such as "14.7 KB". */
export const sizeLabel = (bytes: number) =>
  bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;

const UNIT: Record<string, number> = { B: 1 / 1024, KB: 1, MB: 1024, GB: 1024 * 1024 };

export const totalSize = (sizes: (string | undefined)[]) => {
  const kb = sizes.reduce((sum, s) => {
    const m = /([\d.]+)\s*([KMG]?B)/i.exec(s || '');
    return sum + (m ? Number(m[1]) * UNIT[m[2].toUpperCase()] : 0);
  }, 0);
  return kb < 1024 ? { value: kb.toFixed(1), unit: 'KB' } : { value: (kb / 1024).toFixed(1), unit: 'MB' };
};
