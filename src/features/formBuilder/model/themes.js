const base = {
  bgColor: '#f3f4f8', bgImage: '', containerBg: '#ffffff', headerBg: '#ffffff', headerColor: '#111827',
  textColor: '#1f2937', labelColor: '#374151', inputBg: '#ffffff',
  buttonBg: '#4f46e5', buttonColor: '#ffffff',
  fontFamily: 'Inter, system-ui, sans-serif', fontSize: 15,
  inputBorderColor: '#d1d5db', inputRadius: 8,
  formWidth: 720, formMinHeight: 0, padding: 32, formAlign: 'center', labelPosition: 'top',
  shadow: 'soft', borderWidth: 0, borderColor: '#e5e7eb', borderStyle: 'solid', borderRadius: 14,
  customCss: '',
};

export const DEFAULT_DESIGN = base;

export const THEMES = {
  modern: { name: 'Modern', design: {} },
  minimal: { name: 'Minimal', design: { bgColor: '#ffffff', buttonBg: '#111827', shadow: 'none', inputRadius: 2, borderRadius: 0, fontFamily: 'Helvetica, Arial, sans-serif' } },
  professional: { name: 'Professional', design: { bgColor: '#eef2f7', headerBg: '#1e3a5f', headerColor: '#ffffff', buttonBg: '#1e3a5f', inputRadius: 4, borderRadius: 6, fontFamily: 'Georgia, serif' } },
  dark: { name: 'Dark', design: { bgColor: '#0b1020', containerBg: '#151b2e', headerBg: '#151b2e', headerColor: '#f9fafb', textColor: '#e5e7eb', labelColor: '#d1d5db', inputBg: '#0f1528', inputBorderColor: '#374151', buttonBg: '#8b5cf6', shadow: 'strong' } },
  colorful: { name: 'Colorful', design: { bgColor: '#fdf2f8', headerBg: '#db2777', headerColor: '#ffffff', buttonBg: '#f97316', inputBorderColor: '#f9a8d4', inputRadius: 14, borderRadius: 22, fontFamily: '"Trebuchet MS", sans-serif' } },
  corporate: { name: 'Corporate', design: { bgColor: '#f1f5f4', headerBg: '#0f766e', headerColor: '#ffffff', buttonBg: '#0f766e', inputRadius: 4, borderRadius: 4, borderWidth: 1, fontFamily: 'Arial, sans-serif' } },
};

/** Apply a theme while keeping layout choices and custom CSS. */
export function applyTheme(current, themeDesign) {
  const keep = ['formWidth', 'formMinHeight', 'padding', 'formAlign', 'labelPosition', 'customCss', 'bgImage'];
  const kept = Object.fromEntries(keep.map((k) => [k, current[k]]));
  return { ...base, ...kept, ...themeDesign };
}
