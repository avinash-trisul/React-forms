// @vitest-environment jsdom
import { afterEach, expect, test } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { createAppTheme } from '../src/theme/muiTheme';
import { useHostThemeMode } from '../src/theme/useHostThemeMode';

afterEach(() => { cleanup(); document.documentElement.removeAttribute('data-bs-theme'); window.location.hash = ''; });

test('both themes build with the right text colour', () => {
  expect(createAppTheme('light').palette.text.primary).toBe('#1f2020');
  expect(createAppTheme('dark').palette.text.primary).toBe('#d8dfee');
});

test('reads ?theme=dark and follows the host attribute', async () => {
  window.location.hash = '#/forms?theme=dark';
  const { result } = renderHook(() => useHostThemeMode());
  expect(result.current[0]).toBe('dark');
  expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
  await act(async () => { document.documentElement.setAttribute('data-bs-theme', 'light'); });
  expect(result.current[0]).toBe('light');
  act(() => result.current[1]());
  expect(document.documentElement.getAttribute('data-bs-theme')).toBe('dark');
});
