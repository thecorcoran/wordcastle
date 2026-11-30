import '../../../packages/core/src/theme/tokens.css';
import './theme-castle/styles.css';
import {
  AudioPlayer,
  AudioStore,
  LiveAnnouncer,
  requestPersistentStorage,
  setupInstallPrompt,
  StateStore,
} from '@word-castle/core';
import { spellingExercise } from './exercises/dictation.js';
import { createSpellingPack, type CustomWordStoreData } from './pack/pack.js';
import { renderExtraPracticeScreen } from './screens/extraPractice.js';
import { renderHomeScreen } from './screens/home.js';
import { renderMyCastleScreen } from './screens/myCastle.js';
import { renderOnboardingScreen } from './screens/onboarding.js';
import { renderParentArea } from './screens/parent/parentArea.js';
import { runPlayScreen, type SessionSummaryData } from './screens/play.js';
import { renderSummaryScreen } from './screens/summary.js';
import { createCastleTheme } from './theme-castle/castle.js';

// The Learning Folk family (learningfolk.com/family/family.js) keeps each child's castle apart.
interface LFFamilyApi {
  storage(): { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };
  chip(): unknown;
  active(): { id: string; name: string } | null;
}
function family(): LFFamilyApi | undefined {
  return (window as unknown as { LFFamily?: LFFamilyApi }).LFFamily;
}
function loadFamily(): Promise<void> {
  return new Promise((resolve) => {
    if (family() || !/learningfolk\.com$|^localhost$/.test(location.hostname)) return resolve();
    const s = document.createElement('script');
    s.src = '/family/family.js';
    s.onload = () => resolve();
    s.onerror = () => resolve();
    document.head.appendChild(s);
  });
}

function boot(): void {
  const root = document.getElementById('app');
  if (!root) return;

  void requestPersistentStorage();

  const fam = family();
  const store = new StateStore('word-castle', fam ? fam.storage() : window.localStorage);
  if (fam) fam.chip();
  // The child's name comes from the family, so it is only typed once across Learning Folk.
  const famKid = fam ? fam.active() : null;
  if (famKid && store.getState().childName !== famKid.name) store.update((prev) => ({ ...prev, childName: famKid.name }));
  const audioStore = new AudioStore('word-castle-audio');
  const player = new AudioPlayer(audioStore, () => ({
    soundEnabled: store.getState().settings.soundEnabled,
    ttsVoiceURI: store.getState().settings.ttsVoiceURI,
  }));
  const announcer = new LiveAnnouncer(document.body);
  const theme = createCastleTheme();

  let pack = createSpellingPack(
    spellingExercise,
    store.getState().customData.spelling as CustomWordStoreData | undefined,
  );

  const rebuildPack = () => {
    pack = createSpellingPack(
      spellingExercise,
      store.getState().customData.spelling as CustomWordStoreData | undefined,
    );
  };

  let canInstall = false;
  const { triggerInstall } = setupInstallPrompt((available) => {
    canInstall = available;
  });

  const goHome = () => {
    if (!store.getState().onboardingDone) {
      renderOnboardingScreen(root, {
        store,
        pack,
        player,
        announce: (m) => announcer.announce(m),
        onComplete: goHome,
      });
      return;
    }

    renderHomeScreen(root, {
      store,
      pack,
      theme,
      player,
      handlers: {
        onStartSession: () => {
          void runPlayScreen(root, {
            store,
            pack,
            theme,
            player,
            announce: (m) => announcer.announce(m),
            onExit: goHome,
            onComplete: (summary: SessionSummaryData) => {
              renderSummaryScreen(root, {
                summary,
                store,
                pack,
                onHome: goHome,
                onMyCastle: goMyCastle,
              });
            },
          });
        },
        onMyCastle: goMyCastle,
        onExtraPractice: () => {
          renderExtraPracticeScreen(root, {
            store,
            pack,
            player,
            announce: (m) => announcer.announce(m),
            onCastleTour: goMyCastle,
            onBack: goHome,
          });
        },
        onParentArea: () => {
          renderParentArea(root, {
            store,
            pack,
            audioStore,
            player,
            onPackChanged: rebuildPack,
            onBack: goHome,
          });
        },
        canInstall,
        onInstall: () => void triggerInstall(),
      },
    });
  };

  const goMyCastle = () => {
    renderMyCastleScreen(root, {
      store,
      pack,
      theme,
      player,
      announce: (m) => announcer.announce(m),
      onBack: goHome,
    });
  };

  goHome();
}

void loadFamily().then(boot);
