import { LANGUAGE_CHANGED, LANGUAGE_CHOICES, LANGUAGE_KEY } from '../core/i18n.ts';
import { element } from './dom.ts';
import type { PanelApi } from './model.ts';

export function languagePicker(
  doc: Document,
  settings: PanelApi['settings'],
  tell: (message: string) => void,
): HTMLSelectElement {
  const select = element(doc, 'select', '', 'language');
  select.setAttribute('aria-label', '语言 / Language');
  for (const [value, name] of LANGUAGE_CHOICES) {
    const option = element(doc, 'option', name);
    option.value = value;
    select.append(option);
  }
  select.value = settings.get<string>(LANGUAGE_KEY, 'auto');
  select.addEventListener('change', () => {
    settings.set(LANGUAGE_KEY, select.value);
    tell(LANGUAGE_CHANGED);
  });
  return select;
}
