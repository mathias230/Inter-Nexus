export interface FormationSlot {
  slotId: string;
  label: string;
  x: number; // 0 (left) to 100 (right)
  y: number; // 0 (top / attack) to 100 (bottom / GK)
}

export const POSITIONS = [
  'POR',
  'DFC',
  'LI',
  'LD',
  'MCD',
  'MC',
  'MI',
  'MD',
  'MCO',
  'EI',
  'ED',
  'SD',
  'DC',
] as const;

export const FORMATIONS: Record<string, FormationSlot[]> = {
  '4-3-3': [
    { slotId: 'gk', label: 'POR', x: 50, y: 90 },
    { slotId: 'lb', label: 'LI', x: 16, y: 72 },
    { slotId: 'lcb', label: 'DFC', x: 38, y: 75 },
    { slotId: 'rcb', label: 'DFC', x: 62, y: 75 },
    { slotId: 'rb', label: 'LD', x: 84, y: 72 },
    { slotId: 'lcm', label: 'MC', x: 28, y: 50 },
    { slotId: 'cdm', label: 'MCD', x: 50, y: 56 },
    { slotId: 'rcm', label: 'MC', x: 72, y: 50 },
    { slotId: 'lw', label: 'EI', x: 18, y: 24 },
    { slotId: 'st', label: 'DC', x: 50, y: 17 },
    { slotId: 'rw', label: 'ED', x: 82, y: 24 },
  ],
  '4-2-3-1': [
    { slotId: 'gk', label: 'POR', x: 50, y: 90 },
    { slotId: 'lb', label: 'LI', x: 16, y: 73 },
    { slotId: 'lcb', label: 'DFC', x: 38, y: 76 },
    { slotId: 'rcb', label: 'DFC', x: 62, y: 76 },
    { slotId: 'rb', label: 'LD', x: 84, y: 73 },
    { slotId: 'ldm', label: 'MCD', x: 36, y: 57 },
    { slotId: 'rdm', label: 'MCD', x: 64, y: 57 },
    { slotId: 'lam', label: 'MI', x: 20, y: 36 },
    { slotId: 'cam', label: 'MCO', x: 50, y: 36 },
    { slotId: 'ram', label: 'MD', x: 80, y: 36 },
    { slotId: 'st', label: 'DC', x: 50, y: 16 },
  ],
  '3-5-2': [
    { slotId: 'gk', label: 'POR', x: 50, y: 90 },
    { slotId: 'lcb', label: 'DFC', x: 26, y: 75 },
    { slotId: 'ccb', label: 'DFC', x: 50, y: 77 },
    { slotId: 'rcb', label: 'DFC', x: 74, y: 75 },
    { slotId: 'lwb', label: 'MI', x: 14, y: 50 },
    { slotId: 'ldm', label: 'MCD', x: 38, y: 56 },
    { slotId: 'rdm', label: 'MCD', x: 62, y: 56 },
    { slotId: 'rwb', label: 'MD', x: 86, y: 50 },
    { slotId: 'cam', label: 'MCO', x: 50, y: 36 },
    { slotId: 'lst', label: 'DC', x: 37, y: 18 },
    { slotId: 'rst', label: 'DC', x: 63, y: 18 },
  ],
  '4-1-2-1-2': [
    { slotId: 'gk', label: 'POR', x: 50, y: 90 },
    { slotId: 'lb', label: 'LI', x: 16, y: 73 },
    { slotId: 'lcb', label: 'DFC', x: 38, y: 76 },
    { slotId: 'rcb', label: 'DFC', x: 62, y: 76 },
    { slotId: 'rb', label: 'LD', x: 84, y: 73 },
    { slotId: 'cdm', label: 'MCD', x: 50, y: 60 },
    { slotId: 'lcm', label: 'MC', x: 30, y: 46 },
    { slotId: 'rcm', label: 'MC', x: 70, y: 46 },
    { slotId: 'cam', label: 'MCO', x: 50, y: 33 },
    { slotId: 'lst', label: 'DC', x: 36, y: 17 },
    { slotId: 'rst', label: 'DC', x: 64, y: 17 },
  ],
  '4-4-2': [
    { slotId: 'gk', label: 'POR', x: 50, y: 90 },
    { slotId: 'lb', label: 'LI', x: 16, y: 73 },
    { slotId: 'lcb', label: 'DFC', x: 38, y: 76 },
    { slotId: 'rcb', label: 'DFC', x: 62, y: 76 },
    { slotId: 'rb', label: 'LD', x: 84, y: 73 },
    { slotId: 'lm', label: 'MI', x: 16, y: 48 },
    { slotId: 'lcm', label: 'MC', x: 39, y: 50 },
    { slotId: 'rcm', label: 'MC', x: 61, y: 50 },
    { slotId: 'rm', label: 'MD', x: 84, y: 48 },
    { slotId: 'lst', label: 'DC', x: 37, y: 19 },
    { slotId: 'rst', label: 'DC', x: 63, y: 19 },
  ],
};

export function getFormationSlots(formation: string): FormationSlot[] {
  return FORMATIONS[formation] ?? FORMATIONS['4-3-3'];
}
