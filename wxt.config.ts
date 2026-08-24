import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],

  manifest: {
    name: 'WhatsUp Workspaces',
    description: 'Separe suas conversas do WhatsApp em diferentes contextos.',
    permissions: ['storage'],
  },
});