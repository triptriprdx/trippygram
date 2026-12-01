import {createSignal, For, onCleanup, onMount, Show} from 'solid-js';
import {GrowHeightReveal} from '@helpers/solid/animations';
import Section from '@components/section';
import Row from '@components/rowTsx';
import RangeSettingSelector from '@components/rangeSettingSelector';
import RadioFieldTsx from '@components/radioFieldTsx';
import CheckboxFieldTsx from '@components/checkboxFieldTsx';
import Modes from '@config/modes';
import {i18n, LangPackKey} from '@lib/langPack';
import I18n from '@lib/langPack';
import rootScope from '@lib/rootScope';
import {useAppSettings} from '@stores/appSettings';
import {useSuperTab} from '@components/solidJsTabs/superTabProvider';
import {subscribeOn} from '@helpers/solid/subscribeOn';
import IS_GEOLOCATION_SUPPORTED from '@environment/geolocationSupport';
import {StateSettings} from '@config/state';
import {AccentPreset, getAccentPresetsForBase, presetThemeId} from '@config/themePresets';
import {BaseTheme} from '@layer';
import Scrollable from '@components/scrollable2';
import themeController from '@helpers/themeController';
import liteMode from '@helpers/liteMode';
import {joinDeepPath} from '@helpers/object/setDeepProperty';
import eachMinute from '@helpers/eachMinute';
import fastSmoothScroll from '@helpers/fastSmoothScroll';
import ChatThemesPicker from '@components/chatThemesPicker';
import ChatBackgroundStore from '@lib/chatBackgroundStore';
import appDownloadManager from '@lib/appDownloadManager';
import {hotReloadGuard} from '@lib/solidjs/hotReloadGuardProvider';
import {getTrippygramAppearance, updateTrippygramAppearance, resetTrippygramAppearance} from '@lib/trippygram/customization';
import {getTrippygramProfiles, saveTrippygramProfile, loadTrippygramProfile, deleteTrippygramProfile, importTrippygramProfile} from '@lib/trippygram/profiles';
import {listTrippygramAssets, getTrippygramAsset, saveTrippygramAsset, deleteTrippygramAsset, applyTrippygramFont, resetTrippygramFont, type TrippygramAsset, type TrippygramAssetKind} from '@lib/trippygram/assets';
import {getTrippygramNavigationSettings, updateTrippygramNavigationSettings, resetTrippygramNavigationSettings, type TrippygramNavigationItem} from '@lib/trippygram/navigation';
import {getTrippygramMotionSettings, updateTrippygramMotionSettings, resetTrippygramMotionSettings} from '@lib/trippygram/motion';

// ─────────────────────────────────────────────────────────────────────────────
// Section 1 — text size, chat background, animations toggle, lite mode entry
// ─────────────────────────────────────────────────────────────────────────────

const SettingsSection = () => {
  const [tab] = useSuperTab();
  const [appSettings, setAppSettings] = useAppSettings();

  const liteModeStatus = (): LangPackKey =>
    appSettings.liteMode.all ? 'Checkbox.Enabled' : 'Checkbox.Disabled';

  const liteModeStatusEl = new I18n.IntlElement();

  const onUpdate = () => {
    liteModeStatusEl.compareAndUpdate({key: liteModeStatus()});
  };

  onMount(() => {
    onUpdate();
    // Warm the Chat Wallpaper picker (one tap away via the row below) so it opens instantly
    // instead of fetching the list + downloading thumbnails only once it's already on screen.
    ChatBackgroundStore.preloadWallPapers(rootScope.managers, appDownloadManager);
  });
  subscribeOn(rootScope)('settings_updated', onUpdate);

  return (
    <Section name="Settings">
      <RangeSettingSelector
        textLeft={i18n('TextSize')}
        textRight={(value) => '' + value}
        step={1}
        value={appSettings.messagesTextSize}
        minValue={12}
        maxValue={20}
        onChange={(value) => setAppSettings('messagesTextSize', value)}
      />
      <Row clickable={() => tab.slider.createTab(hotReloadGuard.tabs.AppChatBackgroundTab).open()}>
        <Row.Icon icon="appearance_filled" />
        <Row.Title>{i18n('ChatBackground')}</Row.Title>
      </Row>
      <Show when={Modes.a11y}>
        <Row>
          <Row.CheckboxFieldToggle>
            <CheckboxFieldTsx stateKey={joinDeepPath('settings', 'increaseContrast')} toggle />
          </Row.CheckboxFieldToggle>
          <Row.Title>{i18n('GeneralSettings.IncreaseContrast')}</Row.Title>
          <Row.Subtitle>{i18n('GeneralSettings.IncreaseContrastInfo')}</Row.Subtitle>
        </Row>
      </Show>
      {/* <Row
        clickable={() => {
          if(liteMode.isEnabled()) {
            toastNew({langPackKey: 'LiteMode.DisableAlert'});
          }
        }}
        disabled={liteMode.isEnabled()}
      >
        <Row.CheckboxField>
          <CheckboxFieldTsx
            checked={!appSettings.liteMode.animations}
            onChange={(value) => setAppSettings('liteMode', 'animations', !value)}
          />
        </Row.CheckboxField>
        <Row.Title>{i18n('EnableAnimations')}</Row.Title>
      </Row> */}
      <Row clickable={() => tab.slider.createTab(hotReloadGuard.tabs.AppPowerSavingTab).open()}>
        <Row.Icon icon="sputnik_filled" />
        <Row.Title titleRight={liteModeStatusEl.element} titleRightSecondary>
          {i18n('LiteMode.EnableText')}
        </Row.Title>
      </Row>
    </Section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Section 2 — color theme picker (horizontal scroller + variant radios)
// ─────────────────────────────────────────────────────────────────────────────

const THEME_VARIANTS: [StateSettings['theme'], LangPackKey][] = [
  ['day', 'ThemeDay'],
  ['night', 'ThemeNight'],
  ['light', 'ThemeLight'],
  ['tinted', 'ThemeTinted'],
  ['system', 'AutoNightSystemDefault']
];

const ThemeSection = () => {
  const stateKey = joinDeepPath('settings', 'theme');

  // Live (id, name) of the global theme. `id` drives the shared picker's
  // selection ring (empty string = the DEFAULT_THEME tile; 'preset:N' from the
  // accent picker matches no tile, so the ring clears — same as the legacy tab);
  // `name` drives the brightness its thumbnails render at (via base theme).
  // Tracked as primitives with a custom equality so we only re-notify the picker
  // when a relevant field actually changes. Every theme apply (tile pick, radio,
  // accent preset, auto-night) dispatches `theme_changed`.
  const readThemeState = () => {
    const theme = themeController.getTheme();
    return {id: String(theme.id ?? ''), name: theme.name};
  };
  const [themeState, setThemeState] = createSignal(readThemeState(), {
    equals: (a, b) => a.id === b.id && a.name === b.name
  });
  subscribeOn(rootScope)('theme_changed', () => setThemeState(readThemeState()));

  const selectedThemeId = () => themeState().id;
  const pickerBaseTheme = (): BaseTheme['_'] => themeController.getBaseThemeForName(themeState().name);

  // Theme variant changes flow through the radio's `stateKey`. Bridge the
  // resulting `settings_updated` to a `theme_change` dispatch (preserved from
  // the legacy tab — this is what reapplies the picked theme everywhere).
  subscribeOn(rootScope)('settings_updated', ({key}) => {
    if(key === stateKey) {
      rootScope.dispatchEvent('theme_change');
    }
  });

  // Accent-color picker is Dark-only: only `baseThemeTinted` has the per-base wallpaper map and
  // surface-derivation formulas wired up (see themeController + themePresets). For day/night/light
  // the picker would render but selections wouldn't visually behave — hide and grow-height-reveal
  // when the user actually lands on Dark.
  const [isDark, setIsDark] = createSignal(themeController.getResolvedThemeName() === 'tinted');
  subscribeOn(rootScope)('theme_changed', () => setIsDark(themeController.getResolvedThemeName() === 'tinted'));

  return (
    <Section name="ColorTheme">
      {/* Shared with the My QR popup (chatThemesPicker.tsx). Pure-UI: selection
          state is owned here. onSelect → applyNewTheme themes the whole app and
          dispatches theme_changed, which feeds selectedThemeId back to re-stripe
          the active tile. baseTheme repaints thumbnails on day/night/tinted switch. */}
      <ChatThemesPicker
        selectedId={selectedThemeId}
        baseTheme={pickerBaseTheme}
        onSelect={(theme) => themeController.applyNewTheme(theme)}
        recenterOnBaseChange
      />
      <form style={{'margin-top': '.5rem'}}>
        {THEME_VARIANTS.map(([value, langKey]) => (
          <Row>
            <Row.RadioField>
              <RadioFieldTsx name="theme" value={value} stateKey={stateKey} />
            </Row.RadioField>
            <Row.Title>{i18n(langKey)}</Row.Title>
          </Row>
        ))}
      </form>
      <GrowHeightReveal when={isDark()} appear={false} class="accent-picker-frame">
        <AccentPickerRow />
      </GrowHeightReveal>
    </Section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Accent-color picker row — ported from iOS' ThemePickerController. Shows a
// "default" swatch + the per-base presets defined in @config/themePresets.
// Tapping a circle routes through themeController.applyAccentPreset so the
// existing applyNewTheme array-preserving codepath is reused; tapping
// "default" calls resetActiveTheme to restore the bundled SETTINGS_INIT entry
// for the current base (so the user can always get back to factory day/night).
// On tinted ("Dark") we skip the default swatch — the factory entry uses the
// blue base-color preset's values, so the blue circle covers both roles.
// ─────────────────────────────────────────────────────────────────────────────

const hexFromInt = (n: number) => '#' + n.toString(16).padStart(6, '0');

const AccentPickerRow = () => {
  let scrollableEl: HTMLDivElement;

  const computeState = () => {
    const theme = themeController.getTheme();
    const base = themeController.getBaseThemeForName(theme.name);
    const presets = getAccentPresetsForBase(base);
    const isTinted = base === 'baseThemeTinted';
    let activeId = String(theme.id ?? '');
    // Tinted factory state has theme.id === '' but the same accent/bubble values as the blue
    // base preset — surface that to the picker so blue reads as active right after install/reset.
    if(isTinted && activeId === '' && presets.length) {
      activeId = presetThemeId(presets[0]);
    }
    return {presets, activeId, showDefault: !isTinted};
  };

  const [state, setState] = createSignal(computeState());

  // Center the active circle horizontally — mirrors the .themes-container behavior where the
  // active thumbnail is auto-scrolled into view after a theme_changed (see ThemeSection).
  const scrollActiveIntoView = () => {
    const active = scrollableEl?.querySelector<HTMLElement>('.accent-circle--active');
    if(!active) return;
    fastSmoothScroll({
      element: active,
      container: scrollableEl,
      axis: 'x',
      position: 'center'
    });
  };

  subscribeOn(rootScope)('theme_changed', () => {
    setState(computeState());
    queueMicrotask(scrollActiveIntoView);
  });

  const onDefault = () => themeController.resetActiveTheme();
  const onPreset = (preset: AccentPreset) => themeController.applyAccentPreset(preset);

  return (
    <Scrollable axis="x" class="accent-picker" ref={(el) => (scrollableEl = el)}>
      <Show when={state().showDefault}>
        <div
          class="accent-circle accent-circle--default"
          classList={{'accent-circle--active': state().activeId === ''}}
          onClick={onDefault}
          title="Default"
        >
          <div class="accent-circle__inner" />
        </div>
      </Show>
      <For each={state().presets}>{(preset) => {
        const accent = hexFromInt(preset.accent_color);
        const fill1 = hexFromInt(preset.message_colors[0] ?? preset.accent_color);
        const fill2 = preset.message_colors[1] !== undefined ? hexFromInt(preset.message_colors[1]) : fill1;
        return (
          <div
            class="accent-circle"
            classList={{'accent-circle--active': state().activeId === presetThemeId(preset)}}
            style={{
              '--accent-circle-ring': accent,
              '--accent-circle-fill-1': fill1,
              '--accent-circle-fill-2': fill2
            }}
            onClick={() => onPreset(preset)}
          >
            <div class="accent-circle__inner" />
          </div>
        );
      }}</For>
    </Scrollable>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Section 3 — distance units (geolocation only)
// ─────────────────────────────────────────────────────────────────────────────

const DistanceUnitsSection = () => {
  const stateKey = joinDeepPath('settings', 'distanceUnit');
  const radios: [StateSettings['distanceUnit'], LangPackKey][] = [
    ['kilometers', 'DistanceUnitsKilometers'],
    ['miles', 'DistanceUnitsMiles']
  ];

  return (
    <Section name="DistanceUnitsTitle">
      <form>
        {radios.map(([value, langKey]) => (
          <Row>
            <Row.RadioField>
              <RadioFieldTsx name="distance-unit" value={value} stateKey={stateKey} />
            </Row.RadioField>
            <Row.Title>{i18n(langKey)}</Row.Title>
          </Row>
        ))}
      </form>
    </Section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Section 4 — time format (h12 / h23) with a live "current time" subtitle
// ─────────────────────────────────────────────────────────────────────────────

const TimeFormatSection = () => {
  const stateKey = joinDeepPath('settings', 'timeFormat');
  const formats: [StateSettings['timeFormat'], LangPackKey][] = [
    ['h12', 'General.TimeFormat.h12'],
    ['h23', 'General.TimeFormat.h23']
  ];

  const items = formats.map(([format, langKey]) => {
    const [subtitle, setSubtitle] = createSignal<string>('');
    return {format, langKey, subtitle, setSubtitle};
  });

  const updateAll = () => {
    const date = new Date();
    items.forEach(({format, setSubtitle}) => {
      const str = date.toLocaleTimeString('en-us-u-hc-' + format, {
        hour: '2-digit',
        minute: '2-digit'
      });
      setSubtitle(str);
    });
  };

  updateAll();
  const cancel = eachMinute(updateAll);
  onCleanup(cancel);

  return (
    <Section name="General.TimeFormat">
      <form>
        {items.map(({format, langKey, subtitle}) => (
          <Row>
            <Row.RadioField>
              <RadioFieldTsx name="time-format" value={format} stateKey={stateKey} />
            </Row.RadioField>
            <Row.Title>{i18n(langKey)}</Row.Title>
            <Row.Subtitle>{subtitle()}</Row.Subtitle>
          </Row>
        ))}
      </form>
    </Section>
  );
};


const TrippygramCustomizationSection = () => {
  const [appearance, setAppearance] = createSignal(getTrippygramAppearance());
  const [profiles, setProfiles] = createSignal(getTrippygramProfiles());
  const [profileName, setProfileName] = createSignal('My profile');
  const [selectedProfile, setSelectedProfile] = createSignal('');

  const saveProfile = () => {
    const next = saveTrippygramProfile(profileName());
    setProfiles(next);
    if(next.length) setSelectedProfile(next[next.length - 1].id);
  };

  const loadProfile = () => {
    if(loadTrippygramProfile(selectedProfile())) {
      setAppearance(getTrippygramAppearance());
    }
  };

  const removeProfile = () => {
    setProfiles(deleteTrippygramProfile(selectedProfile()));
    setSelectedProfile('');
  };

  const exportProfiles = () => {
    const blob = new Blob([JSON.stringify(profiles(), null, 2)], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trippygram-profiles.json';
    link.click();
    URL.revokeObjectURL(url);
  };

  const importProfileFile = (file?: File) => {
    if(!file || file.size > 64 * 1024) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const entries = Array.isArray(parsed) ? parsed : [parsed];
        let next = getTrippygramProfiles();
        for(const entry of entries) next = importTrippygramProfile(entry);
        setProfiles(next);
      } catch {
        // Invalid profile files are ignored without interrupting the messenger.
      }
    };
    reader.readAsText(file);
  };

  const update = (patch: Partial<ReturnType<typeof getTrippygramAppearance>>) => {
    setAppearance(updateTrippygramAppearance(patch));
  };

  const reset = () => setAppearance(resetTrippygramAppearance());

  return (
    <Section name="Settings">
      <div class="trippygram-customization">
        <div class="trippygram-customization__heading">TRIPPYGRAM appearance</div>
        <label class="trippygram-customization__control">
          <span>Accent colour</span>
          <input
            aria-label="Accent colour"
            type="color"
            value={appearance().accentColor}
            onInput={(event) => update({accentColor: event.currentTarget.value})}
          />
        </label>
        <label class="trippygram-customization__control">
          <span>Background colour</span>
          <input
            aria-label="Background colour"
            type="color"
            value={appearance().backgroundColor || '#ffffff'}
            onInput={(event) => update({backgroundColor: event.currentTarget.value})}
          />
        </label>
        <button type="button" class="trippygram-customization__action" onClick={() => update({backgroundColor: null})}>
          Use theme background
        </button>
        <label class="trippygram-customization__control">
          <span>Text colour</span>
          <input
            aria-label="Text colour"
            type="color"
            value={appearance().textColor || '#202124'}
            onInput={(event) => update({textColor: event.currentTarget.value})}
          />
        </label>
        <button type="button" class="trippygram-customization__action" onClick={() => update({textColor: null})}>
          Use theme text
        </button>
        <label class="trippygram-customization__control">
          <span>Glass effect</span>
          <input
            aria-label="Glass effect"
            type="checkbox"
            checked={appearance().glassEnabled}
            onChange={(event) => update({glassEnabled: event.currentTarget.checked})}
          />
        </label>
        <label class="trippygram-customization__control">
          <span>Glass transparency</span>
          <input
            aria-label="Glass transparency"
            type="range"
            min="35"
            max="95"
            value={Math.round(appearance().glassOpacity * 100)}
            onInput={(event) => update({glassOpacity: Number(event.currentTarget.value) / 100})}
          />
          <span class="trippygram-customization__value">{Math.round(appearance().glassOpacity * 100)}%</span>
        </label>
        <label class="trippygram-customization__control">
          <span>Glass blur</span>
          <input
            aria-label="Glass blur"
            type="range"
            min="0"
            max="32"
            value={appearance().glassBlur}
            onInput={(event) => update({glassBlur: Number(event.currentTarget.value)})}
          />
          <span class="trippygram-customization__value">{appearance().glassBlur}px</span>
        </label>
        <label class="trippygram-customization__control">
          <span>Corner radius</span>
          <input
            aria-label="Corner radius"
            type="range"
            min="8"
            max="32"
            value={appearance().cornerRadius}
            onInput={(event) => update({cornerRadius: Number(event.currentTarget.value)})}
          />
          <span class="trippygram-customization__value">{appearance().cornerRadius}px</span>
        </label>
        <label class="trippygram-customization__control">
          <span>Shadow strength</span>
          <input
            aria-label="Shadow strength"
            type="range"
            min="0"
            max="100"
            value={appearance().shadowStrength}
            onInput={(event) => update({shadowStrength: Number(event.currentTarget.value)})}
          />
          <span class="trippygram-customization__value">{appearance().shadowStrength}%</span>
        </label>
        <label class="trippygram-customization__control">
          <span>Interface scale</span>
          <input
            aria-label="Interface scale"
            type="range"
            min="90"
            max="110"
            value={appearance().interfaceScale}
            onInput={(event) => update({interfaceScale: Number(event.currentTarget.value)})}
          />
          <span class="trippygram-customization__value">{appearance().interfaceScale}%</span>
        </label>
        <div class="trippygram-customization__profiles">
          <div class="trippygram-customization__heading">Appearance profiles</div>
          <label class="trippygram-customization__control">
            <span>Profile name</span>
            <input
              aria-label="Profile name"
              type="text"
              maxlength="32"
              value={profileName()}
              onInput={(event) => setProfileName(event.currentTarget.value)}
            />
          </label>
          <button type="button" class="trippygram-customization__action" onClick={saveProfile}>
            Save current appearance
          </button>
          <label class="trippygram-customization__control">
            <span>Saved profiles</span>
            <select
              aria-label="Saved profiles"
              value={selectedProfile()}
              onChange={(event) => setSelectedProfile(event.currentTarget.value)}
            >
              <option value="">Choose a profile</option>
              <For each={profiles()}>{(profile) =>
                <option value={profile.id}>{profile.name}</option>
              }</For>
            </select>
          </label>
          <div class="trippygram-customization__profile-actions">
            <button type="button" class="trippygram-customization__action" disabled={!selectedProfile()} onClick={loadProfile}>
              Apply
            </button>
            <button type="button" class="trippygram-customization__action" disabled={!selectedProfile()} onClick={removeProfile}>
              Delete
            </button>
          </div>
          <div class="trippygram-customization__profile-actions">
            <button type="button" class="trippygram-customization__action" disabled={!profiles().length} onClick={exportProfiles}>
              Export profiles
            </button>
            <label class="trippygram-customization__action trippygram-customization__import">
              Import profiles
              <input
                aria-label="Import profiles"
                type="file"
                accept="application/json,.json"
                onChange={(event) => importProfileFile(event.currentTarget.files?.[0])}
              />
            </label>
          </div>
        </div>
        <button type="button" class="trippygram-customization__reset" onClick={reset}>
          Reset TRIPPYGRAM appearance
        </button>
      </div>
    </Section>
  );
};

const TrippygramMotionSection = () => {
  const [settings, setSettings] = createSignal(getTrippygramMotionSettings());

  const update = (patch: Partial<ReturnType<typeof getTrippygramMotionSettings>>) => {
    setSettings(updateTrippygramMotionSettings(patch));
  };

  const reset = () => setSettings(resetTrippygramMotionSettings());

  return (
    <Section name="Settings">
      <div class="trippygram-customization__motion">
        <div class="trippygram-customization__heading">Animations and transitions</div>
        <label class="trippygram-customization__navigation-row">
          <span>Enable animations</span>
          <input type="checkbox" checked={settings().enabled} onChange={(event) => update({enabled: event.currentTarget.checked})} />
        </label>
        <label class="trippygram-customization__control">
          <span>Animation speed</span>
          <input
            aria-label="Animation speed"
            type="range"
            min="0.5"
            max="1.5"
            step="0.1"
            value={settings().speed}
            onInput={(event) => update({speed: Number(event.currentTarget.value)})}
          />
          <span class="trippygram-customization__value">{settings().speed.toFixed(1)}×</span>
        </label>
        <div class="trippygram-customization__heading">Individual transitions</div>
        <label class="trippygram-customization__navigation-row">
          <span>Screen and panel transitions</span>
          <input type="checkbox" checked={settings().screenTransitions} disabled={!settings().enabled} onChange={(event) => update({screenTransitions: event.currentTarget.checked})} />
        </label>
        <label class="trippygram-customization__navigation-row">
          <span>Chat and message transitions</span>
          <input type="checkbox" checked={settings().chatTransitions} disabled={!settings().enabled} onChange={(event) => update({chatTransitions: event.currentTarget.checked})} />
        </label>
        <label class="trippygram-customization__navigation-row">
          <span>Button transitions</span>
          <input type="checkbox" checked={settings().buttonTransitions} disabled={!settings().enabled} onChange={(event) => update({buttonTransitions: event.currentTarget.checked})} />
        </label>
        <button type="button" class="trippygram-customization__action" onClick={reset}>
          Reset animation settings
        </button>
      </div>
    </Section>
  );
};

const TrippygramAssetsSection = () => {
  const [assets, setAssets] = createSignal<TrippygramAsset[]>([]);
  const [error, setError] = createSignal('');
  const [selectedFont, setSelectedFont] = createSignal('');
  const [previewUrl, setPreviewUrl] = createSignal('');
  const [previewName, setPreviewName] = createSignal('');

  onCleanup(() => {
    if(previewUrl()) URL.revokeObjectURL(previewUrl());
  });

  onMount(() => {
    void listTrippygramAssets().then((next) => {
      setAssets(next);
      const firstFont = next.find((asset) => asset.kind === 'font');
      if(firstFont) setSelectedFont(firstFont.id);
    }).catch((reason) => {
      setError(reason instanceof Error ? reason.message : 'Asset storage is unavailable.');
    });
  });

  const importAsset = async(kind: TrippygramAssetKind, file?: File) => {
    if(!file) return;
    setError('');
    try {
      setAssets(await saveTrippygramAsset(file, kind));
    } catch(reason) {
      setError(reason instanceof Error ? reason.message : 'Could not import this file.');
    }
  };

  const removeAsset = async(id: string) => {
    try {
      setAssets(await deleteTrippygramAsset(id));
      if(id === selectedFont()) {
        resetTrippygramFont();
        setSelectedFont('');
      }
    } catch(reason) {
      setError(reason instanceof Error ? reason.message : 'Could not delete this file.');
    }
  };

  const applyFont = async() => {
    if(!selectedFont()) return;
    try {
      await applyTrippygramFont(selectedFont());
      setError('');
    } catch(reason) {
      setError(reason instanceof Error ? reason.message : 'Could not apply this font.');
    }
  };

  const previewAsset = async(asset: TrippygramAsset) => {
    try {
      const stored = await getTrippygramAsset(asset.id);
      if(!stored) throw new Error('This resource is no longer available.');
      const url = URL.createObjectURL(stored.blob);
      if(asset.kind === 'sound') {
        const audio = new Audio(url);
        audio.addEventListener('ended', () => URL.revokeObjectURL(url), {once: true});
        void audio.play().catch(() => {
          URL.revokeObjectURL(url);
          setError('This sound could not be played in the current browser.');
        });
        return;
      }

      if(previewUrl()) URL.revokeObjectURL(previewUrl());
      setPreviewUrl(url);
      setPreviewName(asset.name);
      setError('');
    } catch(reason) {
      setError(reason instanceof Error ? reason.message : 'Could not preview this resource.');
    }
  };

  return (
    <Section name="Settings">
      <div class="trippygram-customization__assets">
        <div class="trippygram-customization__heading">Custom resources</div>
        <p class="trippygram-customization__note">
          Import sound files, PNG/WebP icons and font files. Files stay in this browser on this device. iOS may restrict custom sounds in background notifications.
        </p>
        <div class="trippygram-customization__asset-imports">
          <label class="trippygram-customization__action">
            Add sound
            <input type="file" accept=".mp3,.ogg,.wav,.m4a,.aac,.webm,audio/*" onChange={(event) => importAsset('sound', event.currentTarget.files?.[0])} />
          </label>
          <label class="trippygram-customization__action">
            Add icon
            <input type="file" accept=".png,.webp,.ico,image/png,image/webp" onChange={(event) => importAsset('icon', event.currentTarget.files?.[0])} />
          </label>
          <label class="trippygram-customization__action">
            Add font
            <input type="file" accept=".woff2,.woff,.ttf,.otf,font/*" onChange={(event) => importAsset('font', event.currentTarget.files?.[0])} />
          </label>
        </div>
        <Show when={assets().some((asset) => asset.kind === 'font')}>
          <div class="trippygram-customization__font-picker">
            <label class="trippygram-customization__control">
              <span>Interface font</span>
              <select
                aria-label="Interface font"
                value={selectedFont()}
                onChange={(event) => setSelectedFont(event.currentTarget.value)}
              >
                <For each={assets().filter((asset) => asset.kind === 'font')}>{(asset) =>
                  <option value={asset.id}>{asset.name}</option>
                }</For>
              </select>
            </label>
            <div class="trippygram-customization__profile-actions">
              <button type="button" class="trippygram-customization__action" disabled={!selectedFont()} onClick={applyFont}>
                Apply font
              </button>
              <button type="button" class="trippygram-customization__action" onClick={() => resetTrippygramFont()}>
                Use default font
              </button>
            </div>
          </div>
        </Show>
        <Show when={error()}>
          <p class="trippygram-customization__error" role="status">{error()}</p>
        </Show>
        <Show when={previewUrl()}>
          <div class="trippygram-customization__icon-preview">
            <img src={previewUrl()} alt={previewName()} />
            <span>{previewName()}</span>
          </div>
        </Show>
        <Show when={assets().length} fallback={<p class="trippygram-customization__note">No imported resources yet.</p>}>
          <div class="trippygram-customization__asset-list">
            <For each={assets()}>{(asset) =>
              <div class="trippygram-customization__asset">
                <div>
                  <strong>{asset.name}</strong>
                  <span>{asset.kind} · {(asset.size / 1024).toFixed(0)} KB</span>
                </div>
                <div class="trippygram-customization__asset-actions">
                  <Show when={asset.kind !== 'font'}>
                    <button type="button" class="trippygram-customization__action" onClick={() => previewAsset(asset)}>
                      Preview
                    </button>
                  </Show>
                  <button type="button" class="trippygram-customization__action" onClick={() => removeAsset(asset.id)}>
                    Remove
                  </button>
                </div>
              </div>
            }</For>
          </div>
        </Show>
      </div>
    </Section>
  );
};

const TrippygramNavigationSection = () => {
  const [settings, setSettings] = createSignal(getTrippygramNavigationSettings());
  const [iconAssets, setIconAssets] = createSignal<TrippygramAsset[]>([]);

  onMount(() => {
    void listTrippygramAssets().then((assets) => {
      setIconAssets(assets.filter((asset) => asset.kind === 'icon'));
    }).catch(() => undefined);
  });
  const labels: Record<TrippygramNavigationItem, string> = {
    chats: 'Chats',
    contacts: 'Contacts',
    calls: 'Calls',
    profile: 'Profile'
  };

  const setVisible = (item: TrippygramNavigationItem, visible: boolean) => {
    setSettings(updateTrippygramNavigationSettings({visible: {[item]: visible}}));
  };

  const moveItem = (item: TrippygramNavigationItem, direction: -1 | 1) => {
    const order = [...settings().order];
    const index = order.indexOf(item);
    const nextIndex = index + direction;
    if(index < 0 || nextIndex < 0 || nextIndex >= order.length) return;
    [order[index], order[nextIndex]] = [order[nextIndex], order[index]];
    setSettings(updateTrippygramNavigationSettings({order}));
  };

  const reset = () => setSettings(resetTrippygramNavigationSettings());

  return (
    <Section name="Settings">
      <div class="trippygram-customization__navigation">
        <div class="trippygram-customization__heading">Mobile navigation</div>
        <p class="trippygram-customization__note">Choose which tabs appear and change their order. Chats always stays enabled.</p>
        <label class="trippygram-customization__control">
          <span>Navigation icon size</span>
          <input
            aria-label="Navigation icon size"
            type="range"
            min="16"
            max="30"
            value={settings().iconSize}
            onInput={(event) => setSettings(updateTrippygramNavigationSettings({iconSize: Number(event.currentTarget.value)}))}
          />
          <span class="trippygram-customization__value">{settings().iconSize}px</span>
        </label>
        <For each={settings().order}>{(item) =>
          <div class="trippygram-customization__navigation-row">
            <label>
              <input
                type="checkbox"
                checked={settings().visible[item]}
                disabled={item === 'chats'}
                onChange={(event) => setVisible(item, event.currentTarget.checked)}
              />
              <span>{labels[item]}</span>
            </label>
            <div class="trippygram-customization__profile-actions">
              <select
                aria-label={`${labels[item]} custom icon`}
                value={settings().customIcons[item] || ''}
                disabled={!iconAssets().length}
                onChange={(event) => setSettings(updateTrippygramNavigationSettings({customIcons: {[item]: event.currentTarget.value || null}}))}
              >
                <option value="">Default icon</option>
                <For each={iconAssets()}>{(asset) =>
                  <option value={asset.id}>{asset.name}</option>
                }</For>
              </select>
              <button
                type="button"
                class="trippygram-customization__action"
                aria-label={`Move ${labels[item]} up`}
                disabled={settings().order.indexOf(item) === 0}
                onClick={() => moveItem(item, -1)}
              >↑</button>
              <button
                type="button"
                class="trippygram-customization__action"
                aria-label={`Move ${labels[item]} down`}
                disabled={settings().order.indexOf(item) === settings().order.length - 1}
                onClick={() => moveItem(item, 1)}
              >↓</button>
            </div>
          </div>
        }</For>
        <button type="button" class="trippygram-customization__action" onClick={reset}>
          Reset navigation
        </button>
      </div>
    </Section>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Tab root
// ─────────────────────────────────────────────────────────────────────────────

const GeneralSettings = () => {
  return (
    <>
      <SettingsSection />
      <ThemeSection />
      <TrippygramCustomizationSection />
      <TrippygramMotionSection />
      <TrippygramNavigationSection />
      <TrippygramAssetsSection />
      {IS_GEOLOCATION_SUPPORTED && <DistanceUnitsSection />}
      <TimeFormatSection />
    </>
  );
};

export default GeneralSettings;
