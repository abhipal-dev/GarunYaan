export interface PlatformSettings {
  publicFleetDemoEnabled: boolean;
}

class SettingsStore {
  private settings: PlatformSettings = {
    publicFleetDemoEnabled: true,
  };

  snapshot(): PlatformSettings {
    return { ...this.settings };
  }

  restore(saved?: Partial<PlatformSettings>): void {
    this.settings = {
      publicFleetDemoEnabled:
        typeof saved?.publicFleetDemoEnabled === 'boolean'
          ? saved.publicFleetDemoEnabled
          : true,
    };
  }

  isPublicFleetDemoEnabled(): boolean {
    return this.settings.publicFleetDemoEnabled;
  }

  setPublicFleetDemoEnabled(enabled: boolean): PlatformSettings {
    this.settings.publicFleetDemoEnabled = enabled;
    return this.snapshot();
  }
}

export const settingsStore = new SettingsStore();
