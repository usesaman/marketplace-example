// Every component of the UI kit once. See extension-sdk docs/ui.md.
import { connect } from './bridge.js';
import * as ui from './saman-ui.js';

try {
  const bridge = await connect();
  await ui.mount(bridge);
  const toast = (message) => bridge.toast('info', message);

  const buttons = ui.card({
    title: 'Buttons',
    description: 'A button stays busy while its promise runs.',
    content: ui.stack(
      ui.row(
        ...['primary', 'secondary', 'tertiary', 'outline', 'ghost', 'danger', 'danger-soft'].map((variant) =>
          ui.button({ label: variant, variant, onClick: () => toast(variant) }),
        ),
      ),
      ui.row(
        ui.button({ label: 'Wait a moment', onClick: () => new Promise((done) => setTimeout(done, 1500)) }),
        ui.button({ label: 'Disabled', disabled: true }),
        ui.link({ label: 'A link', onClick: () => toast('link') }),
        ui.spinner(),
      ),
    ),
  });

  const form = ui.card({
    title: 'Form',
    content: ui.stack(
      ui.textField({ label: 'Name', placeholder: 'Ada Lovelace', description: 'Shown to your team.' }),
      ui.select({ label: 'Priority', options: ['Low', 'Medium', 'High'], value: 'Medium' }),
      ui.textField({ label: 'Note', multiline: true }),
      ui.checkbox({ label: 'Send me a copy', checked: true }),
      ui.switchToggle({ label: 'Notifications' }),
    ),
    footer: ui.row(ui.button({ label: 'Save', onClick: () => toast('Saved') }), ui.button({ label: 'Cancel', variant: 'tertiary' })),
  });

  const status = ui.card({
    title: 'Status',
    content: ui.stack(
      ui.row(...['default', 'accent', 'success', 'warning', 'danger'].map((color) => ui.chip({ label: color, color }))),
      ui.alert({ status: 'accent', title: 'Good to know', description: 'The page follows light and dark mode.' }),
      ui.alert({ status: 'danger', title: 'Something failed', description: 'Say what to do next.' }),
    ),
  });

  const data = ui.card({
    title: 'Table',
    content: ui.table({
      label: 'Example issues',
      columns: ['Key', 'Title', 'Status'],
      rows: [
        ['WORK-1', 'First steps', ui.chip({ label: 'Done', color: 'success' })],
        ['WORK-2', 'Next steps', ui.chip({ label: 'In progress', color: 'accent' })],
      ],
    }),
  });

  document.body.append(ui.stack(ui.grid(buttons, form), ui.grid(status, data)));
  bridge.ready();
} catch (error) {
  ui.applyTheme();
  document.body.append(ui.alert({ status: 'danger', title: error.message }));
}
