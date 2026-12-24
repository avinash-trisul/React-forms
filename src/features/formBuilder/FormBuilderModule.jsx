import React, { useEffect, useState } from 'react';
import { Route, Routes, useParams } from 'react-router-dom';
import { Alert, Box, CircularProgress } from '@mui/material';
import Dashboard from './dashboard/Dashboard';
import EditorPage from './editor/EditorPage';
import Frame from './render/Frame';
import PreviewForm from './render/PreviewForm';
import { getApi } from './api/formsApi';

/** The published form, as an end user sees it. */
function LiveForm() {
  const { formId } = useParams();
  const [state, setState] = useState({});
  useEffect(() => {
    let live = true;
    getApi().forms.get(formId).then((form) => live && setState({ form }), (e) => live && setState({ error: e.message }));
    return () => { live = false; };
  }, [formId]);
  const { form, error } = state;
  if (error) return <Alert severity="error">{error}</Alert>;
  if (!form) return <Box sx={{ p: 8, textAlign: 'center' }}><CircularProgress /></Box>;
  if (form.status !== 'published') return <Alert severity="warning">This form is not published.</Alert>;
  if (form.customHtml !== null) return <iframe title={form.name} sandbox="allow-scripts allow-forms" srcDoc={form.customHtml} style={{ border: 0, width: '100%', height: '100%' }} />;
  const submit = async (_, { data, secretKeys }) => {
    if (form.settings.submission.store) await getApi().submissions.create(form.id, data, { secretKeys });
    const url = form.settings.redirectUrl;
    if (/^https?:\/\//i.test(url)) window.location.assign(url);
  };
  return <Frame title={form.name} design={form.design}><PreviewForm form={form} onSubmitted={submit} /></Frame>;
}

/** Mount under any path, e.g. <Route path="/forms/*" element={<FormBuilderModule />} />. */
export default function FormBuilderModule({ height = '100vh' }) {
  return (
    <Box sx={{ height }}>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path=":formId" element={<EditorPage />} />
        <Route path=":formId/view" element={<LiveForm />} />
      </Routes>
    </Box>
  );
}
