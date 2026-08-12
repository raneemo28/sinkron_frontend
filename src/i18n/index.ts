import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { getLocales } from 'expo-localization';
import { I18nManager } from 'react-native';
import { useSettingsStore } from '../store/settingsStore';

const enTranslations = require('./en/translation.json');
const arTranslations = require('./ar/translation.json');

const resources = {
  en: { translation: enTranslations },
  ar: { translation: arTranslations },
};

i18n.use(initReactI18next).init({
  resources,
  lng: 'ar',
  fallbackLng: 'ar',
  interpolation: { escapeValue: false },
});

export async function initLanguage() {
  try {
    await useSettingsStore.getState().load();
    const settings = useSettingsStore.getState();
    const lang = settings.language || 'ar';
    if (lang !== i18n.language) {
      i18n.changeLanguage(lang);
    }
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(lang === 'ar');
  } catch {
    I18nManager.allowRTL(true);
    I18nManager.forceRTL(true);
  }
}

export function setupLanguage(lang: string) {
  i18n.changeLanguage(lang);
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(lang === 'ar');
}

export default i18n;

