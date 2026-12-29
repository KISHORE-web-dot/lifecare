import { useState } from 'react';
import { CheckCircle2, Download, Smartphone, WifiOff } from 'lucide-react';
import { useI18n } from '../LanguageContext';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { LifeCareCard, Modal } from './CommonComponents';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { tr } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        aria-label={tr('Install Android App', 'Android செயலி நிறுவு')}
        className={
          compact
            ? 'h-11 px-3 rounded-2xl bg-[#1677E8] hover:bg-[#0E56B3] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors'
            : 'w-full flex items-center justify-center gap-2 rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] px-3.5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors'
        }
      >
        <Download className="h-4 w-4 shrink-0" />
        <span className="truncate">
          {isInstallable
            ? tr('Install App', 'செயலி நிறுவு')
            : compact
              ? tr('Get App', 'செயலி')
              : tr('Install Android App', 'Android செயலி நிறுவு')}
        </span>
      </button>

      <Modal
        open={showGuide}
        title={
          isIOS
            ? tr('Install LifeCare on iPhone / iPad', 'iPhone / iPad-இல் LifeCare நிறுவவும்')
            : tr('Install LifeCare Android App', 'LifeCare Android செயலியை நிறுவவும்')
        }
        onClose={() => setShowGuide(false)}
      >
          <div className="space-y-3 text-sm text-[#172B4D] dark:text-[#F1F5F9]">
            {isIOS ? (
              <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                <li>
                  {tr(
                    'Open LifeCare in Safari and tap the Share button at the bottom.',
                    'Safari-இல் LifeCare-ஐத் திறந்து கீழே உள்ள பகிர் (Share) பொத்தானைத் தட்டவும்.'
                  )}
                </li>
                <li>
                  {tr(
                    'Scroll down and tap "Add to Home Screen".',
                    'கீழே உருட்டி "Add to Home Screen" என்பதைத் தட்டவும்.'
                  )}
                </li>
                <li>
                  {tr(
                    'Tap "Add" to launch LifeCare in full-screen app mode.',
                    'முழுத்திரை செயலி பயன்முறையில் தொடங்க "Add" என்பதைத் தட்டவும்.'
                  )}
                </li>
              </ol>
            ) : (
              <ol className="list-decimal pl-5 space-y-2 text-xs sm:text-sm text-[#475569] dark:text-[#CBD5E1]">
                <li>
                  {tr(
                    'Open this page directly in Google Chrome on your Android phone.',
                    'உங்கள் Android தொலைபேசியில் Google Chrome-இல் இந்தப் பக்கத்தைத் திறக்கவும்.'
                  )}
                </li>
                <li>
                  {tr(
                    'Tap the 3-dot menu (⋮) in the top-right corner of Chrome.',
                    'Chrome-இன் மேல் வலது மூலையில் உள்ள 3-புள்ளி மெனுவை (⋮) தட்டவும்.'
                  )}
                </li>
                <li>
                  {tr(
                    'Select "Install app" or "Add to Home screen" and confirm Install.',
                    '"Install app" அல்லது "Add to Home screen" என்பதைத் தேர்ந்தெடுத்து நிறுவுவதை உறுதிப்படுத்தவும்.'
                  )}
                </li>
              </ol>
            )}
            <p className="rounded-xl bg-[#EAF0F8] dark:bg-[#1E2D45] p-3 text-xs text-[#475569] dark:text-[#CBD5E1]">
              {tr(
                'Once installed, LifeCare gets its own Android home-screen icon, standalone full-screen window, offline shell access, and quick shortcuts for Emergency SOS, Report Lab, and AI Health.',
                'நிறுவப்பட்டதும், LifeCare-க்கு தனி முகப்புத் திரை ஐகான், முழுத்திரை செயலி தோற்றம், ஆஃப்லைன் ஆதரவு மற்றும் SOS / அறிக்கை ஆய்வு குறுக்குவழிகள் கிடைக்கும்.'
              )}
            </p>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white py-2.5 text-sm font-semibold"
            >
              {tr('Got it', 'புரிந்தது')}
            </button>
          </div>
      </Modal>
    </>
  );
}

export function AndroidAppInstallCard() {
  const { tr } = useI18n();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  return (
    <LifeCareCard>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-xl bg-[#DCEBFF] dark:bg-[#123769] text-[#1677E8] flex items-center justify-center shrink-0">
            <Smartphone className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-bold text-base">
              {tr('Android & Mobile App Mode', 'Android & மொபைல் செயலி பயன்முறை')}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              {isInstalled
                ? tr(
                    'Running as an installed standalone mobile app',
                    'நிறுவப்பட்ட முழுத்திரை மொபைல் செயலியாக இயங்குகிறது'
                  )
                : tr(
                    'Install LifeCare on your Android home screen with offline shell & SOS shortcuts',
                    'உங்கள் Android முகப்புத் திரையில் ஆஃப்லைன் & SOS குறுக்குவழிகளுடன் நிறுவவும்'
                  )}
            </p>
          </div>
        </div>
        {isInstalled && <CheckCircle2 className="h-5 w-5 text-[#198754] shrink-0" />}
      </div>

      {!isInstalled && (
        <div className="space-y-2.5 pt-1">
          {isInstallable ? (
            <button
              type="button"
              onClick={() => void install()}
              className="w-full rounded-xl bg-[#1677E8] hover:bg-[#0E56B3] text-white py-2.5 text-sm font-semibold flex items-center justify-center gap-2"
            >
              <Download className="h-4 w-4" />
              <span>{tr('Install LifeCare Android App Now', 'LifeCare Android செயலியை இப்போது நிறுவு')}</span>
            </button>
          ) : (
            <div className="rounded-xl bg-[#F5F8FC] dark:bg-[#0B1320] p-3 text-xs text-[#475569] dark:text-[#CBD5E1] space-y-1">
              <div className="font-semibold text-[#172B4D] dark:text-[#F1F5F9]">
                {isIOS
                  ? tr('How to install on iPhone / iPad:', 'iPhone / iPad-இல் நிறுவுவது எப்படி:')
                  : tr('How to install on Android Chrome:', 'Android Chrome-இல் நிறுவுவது எப்படி:')}
              </div>
              <p>
                {isIOS
                  ? tr(
                      'Open in Safari → tap Share → tap "Add to Home Screen".',
                      'Safari-இல் திறந்து → பகிர் (Share) → "Add to Home Screen" தட்டவும்.'
                    )
                  : tr(
                      'Open the app URL in Chrome → tap ⋮ menu → tap "Install app" or "Add to Home screen".',
                      'Chrome-இல் திறந்து → ⋮ மெனுவைத் தட்டி → "Install app" அல்லது "Add to Home screen" என்பதைத் தேர்ந்தெடுக்கவும்.'
                    )}
              </p>
            </div>
          )}
        </div>
      )}
    </LifeCareCard>
  );
}

export function OfflineIndicator() {
  const { tr } = useI18n();
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-3 right-3 z-50 no-print flex items-center gap-2 rounded-xl bg-[#F59E0B] px-3 py-2 text-xs font-bold text-white shadow-lg">
      <WifiOff className="h-3.5 w-3.5 shrink-0" />
      <span>
        {tr(
          'Offline Mode — Cached view active',
          'ஆஃப்லைன் பயன்முறை — சேமித்த தரவு இயங்குகிறது'
        )}
      </span>
    </div>
  );
}
