import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert, Box, Button, FormControlLabel, Paper, Stack, Switch } from '@mui/material';
import { editorActions as ed } from '../store';
import { Group, Text, Num, Select } from './controls';

export default function SettingsTab() {
  const dispatch = useDispatch();
  const form = useSelector((s) => s.formBuilder.editor.present);
  const s = form.settings;
  const set = (patch) => dispatch(ed.updateSettings(patch));
  const nested = (group) => (patch) => set({ [group]: { ...s[group], ...patch } });
  const spam = nested('spam');
  const sub = nested('submission');
  const note = nested('notifications');
  const toggle = (label, checked, onChange) => <FormControlLabel label={label} control={<Switch checked={!!checked} onChange={(e) => onChange(e.target.checked)} />} />;
  const badUrl = (u) => !!u && !/^https?:\/\//i.test(u);
  const urlProps = (u) => ({ error: badUrl(u), helperText: badUrl(u) ? 'Must start with http:// or https://' : undefined });

  return (
    <Box sx={{ height: '100%', overflowY: 'auto', p: 2, bgcolor: 'background.default' }}>
      <Paper sx={{ maxWidth: 680, mx: 'auto', p: 3 }}>
        <Group title="General">
          <Text label="Form Name" value={form.name} onChange={(v) => dispatch(ed.setName(v))} />
          <Text label="Heading (defaults to the form name)" value={s.heading} onChange={(heading) => set({ heading })} />
          <Text label="Badge above the title (optional)" value={s.badge} onChange={(badge) => set({ badge })} />
          <Text label="Form Description" multiline minRows={2} value={s.description} onChange={(description) => set({ description })} />
          <Text label="Submit Button Text" value={s.submitText} onChange={(submitText) => set({ submitText })} />
          {toggle('Form enabled (accepting responses)', s.enabled, (enabled) => set({ enabled }))}
          {!s.enabled && <Text label="Disabled message" value={s.disabledMessage} onChange={(disabledMessage) => set({ disabledMessage })} />}
        </Group>
        <Group title="Required fields">
          <Select label="Required marker" value={s.requiredMarker} onChange={(requiredMarker) => set({ requiredMarker })} options={[['asterisk', 'Asterisk *'], ['text', '"(required)"'], ['none', 'None']]} />
          <Text label="Required error message" value={s.requiredMessage} onChange={(requiredMessage) => set({ requiredMessage })} />
          <Stack direction="row" spacing={1}>
            <Button size="small" variant="outlined" onClick={() => dispatch(ed.requireAll(true))}>Make all fields required</Button>
            <Button size="small" variant="outlined" onClick={() => dispatch(ed.requireAll(false))}>Make all optional</Button>
          </Stack>
        </Group>
        <Group title="Spam protection">
          {toggle('Honeypot field', s.spam.honeypot, (honeypot) => spam({ honeypot }))}
          {toggle('Math question', s.spam.mathChallenge, (mathChallenge) => spam({ mathChallenge }))}
          <Num label="Minimum seconds before submit" value={s.spam.minSeconds} onChange={(minSeconds) => spam({ minSeconds })} />
          <Alert severity="info">These run in the browser and stop only simple bots. Your server must still validate, rate-limit and, if needed, verify a CAPTCHA.</Alert>
        </Group>
        <Group title="Submissions">
          <Text label="Submission endpoint URL (used by exported HTML)" value={s.submission.endpoint} onChange={(endpoint) => sub({ endpoint })} {...urlProps(s.submission.endpoint)} />
          <Select label="HTTP method" value={s.submission.method} onChange={(method) => sub({ method })} options={[['POST', 'POST'], ['PUT', 'PUT'], ['GET', 'GET']]} />
          {!s.submission.endpoint && <Alert severity="warning">With no endpoint, downloaded HTML shows the success message but does not send data anywhere.</Alert>}
          {toggle('Store responses from in-app forms', s.submission.store, (store) => sub({ store }))}
          {toggle('Clear form after submitting', s.submission.resetAfterSubmit, (resetAfterSubmit) => sub({ resetAfterSubmit }))}
        </Group>
        <Group title="Notifications">
          {toggle('Email notifications', s.notifications.enabled, (enabled) => note({ enabled }))}
          {s.notifications.enabled && <>
            <Text label="Recipient emails (comma separated)" value={s.notifications.emails} onChange={(emails) => note({ emails })} />
            <Text label="Email subject" value={s.notifications.subject} onChange={(subject) => note({ subject })} />
            <Alert severity="info">Saved with the form. Your backend has to send the emails.</Alert>
          </>}
          <Text label="Webhook URL (exported HTML, after the endpoint accepts)" value={s.notifications.webhookUrl} onChange={(webhookUrl) => note({ webhookUrl })} {...urlProps(s.notifications.webhookUrl)} />
        </Group>
      </Paper>
    </Box>
  );
}

export function ThankYouTab() {
  const dispatch = useDispatch();
  const s = useSelector((state) => state.formBuilder.editor.present.settings);
  const set = (patch) => dispatch(ed.updateSettings(patch));
  const bad = !!s.redirectUrl && !/^https?:\/\//i.test(s.redirectUrl);
  return (
    <Box sx={{ height: '100%', overflowY: 'auto', p: 2, bgcolor: 'background.default' }}>
      <Paper sx={{ maxWidth: 680, mx: 'auto', p: 3 }}>
        <Group title="After submitting">
          <Text label="Success Message" multiline minRows={2} value={s.successMessage} onChange={(successMessage) => set({ successMessage })} />
          <Text label="Redirect URL After Submission" value={s.redirectUrl} onChange={(redirectUrl) => set({ redirectUrl })}
            error={bad} helperText={bad ? 'Must start with http:// or https://' : undefined} />
          <FormControlLabel label='Show "Submit another response"' control={<Switch checked={!!s.submission.showAnother}
            onChange={(e) => set({ submission: { ...s.submission, showAnother: e.target.checked } })} />} />
        </Group>
      </Paper>
    </Box>
  );
}
