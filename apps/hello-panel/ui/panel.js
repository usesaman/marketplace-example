// bridge.js, saman-ui.js and saman-ui.css come from extension-sdk (npm run sync-ui); see its docs/ui.md.
// This file is a separate script because the page's policy allows scripts from the package only, never inline ones.
import { connect } from './bridge.js';
import * as ui from './saman-ui.js';

const TEXTS = {
  en: { hello: 'Hello', from: 'from', label: 'Your greeting', save: 'Save', saved: 'Saved' },
  de: { hello: 'Hallo', from: 'von', label: 'Dein Gruß', save: 'Speichern', saved: 'Gespeichert' },
};

try {
  const bridge = await connect();
  const context = await ui.mount(bridge);
  const t = TEXTS[context.locale.slice(0, 2)] ?? TEXTS.en;
  const stored = await bridge.storage.get('greeting', 'user');
  let greeting = stored?.value ?? t.hello;
  let issue = context.issue.key;

  const line = ui.text('');
  const show = () => (line.textContent = `${greeting} ${t.from} ${issue}, ${context.user.displayName}!`);
  show();
  const field = ui.textField({ label: t.label, value: greeting });
  const save = ui.button({
    label: t.save,
    size: 'sm',
    onClick: async () => {
      try {
        await bridge.storage.set('greeting', 'user', field.value);
        greeting = field.value;
        show();
        await bridge.toast('success', t.saved);
      } catch (error) {
        await bridge.toast('error', error.message);
      }
    },
  });
  document.body.append(ui.stack(line, field, ui.row(save)));
  bridge.on('context.changed', (next) => {
    issue = next.issue.key;
    show();
  });
  bridge.ready();
} catch (error) {
  ui.applyTheme();
  document.body.append(ui.alert({ status: 'danger', title: error.message }));
}
