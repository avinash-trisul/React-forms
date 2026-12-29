/* A static, scaled-down picture of a template. Scripts are blocked by the empty sandbox. */
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box } from '@mui/material';
import { generateHtml } from '../render/exportHtml';

const PAGE_WIDTH = 760;
const HEIGHT = 188;

export function templateHtml(template) {
  const form = template.custom ? { ...template.form, name: template.name } : template.build();
  return form.customHtml ?? generateHtml({ ...form, customHtml: null });
}

export default function Thumbnail({ template }) {
  const box = useRef(null);
  const [width, setWidth] = useState(294);
  const html = useMemo(() => templateHtml(template), [template.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(box.current);
    return () => observer.disconnect();
  }, []);

  const scale = width / PAGE_WIDTH;
  return (
    <Box ref={box} sx={{ height: HEIGHT, overflow: 'hidden', borderRadius: '10px', pointerEvents: 'none' }}>
      <iframe title="" aria-hidden="true" tabIndex={-1} sandbox="" loading="lazy" scrolling="no" srcDoc={html}
        style={{ border: 0, width: PAGE_WIDTH, height: HEIGHT / scale, transform: `scale(${scale})`, transformOrigin: 'top left' }} />
    </Box>
  );
}
