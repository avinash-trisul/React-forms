/* Renders React children inside an iframe: real viewport widths for device preview,
   and the form's custom CSS cannot leak into the host application. */
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { fullCss } from './css';

export default function Frame({ design, title, children, style }) {
  const [doc, setDoc] = useState(null);
  return (
    <iframe title={title} style={{ border: 0, width: '100%', height: '100%', ...style }}
      srcDoc="<!DOCTYPE html><html><head><meta name='viewport' content='width=device-width'></head><body style='margin:0'></body></html>"
      onLoad={(e) => setDoc(e.currentTarget.contentDocument)}>
      {doc && createPortal(<><style>{fullCss(design)}</style>{children}</>, doc.body)}
    </iframe>
  );
}
