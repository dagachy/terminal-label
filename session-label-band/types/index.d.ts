declare module 'claude-code' {
  interface PluginState {
    'session-label-band': { label: string; color: string }
  }
}

export type Palette = { bg: string; fg: string }
