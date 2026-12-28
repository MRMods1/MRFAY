import React, { useEffect, useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, FlatList, StyleSheet, StatusBar } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Audio } from 'expo-av';
import {
  MusicLibrary,
  Track,
  loadCachedLibraries,
  syncLibraries,
} from './src/services/librarySync';
import {
  OfflineMap,
  downloadTrackForOffline,
  loadOfflineIndex,
  removeOfflineTrack,
} from './src/services/offlineStorage';
import { resolveTrackSource } from './src/services/playbackResolver';
import { Lang, TRANSLATIONS } from './src/i18n/translations';
import SettingsScreen from './src/screens/SettingsScreen';

export default function App() {
  const [tab, setTab] = useState<'library' | 'settings'>('library');
  const [lang, setLang] = useState<Lang>('ar');
  const [autoSync, setAutoSync] = useState(true);
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [libraries, setLibraries] = useState<MusicLibrary[]>([]);
  const [activeLibId, setActiveLibId] = useState<string>('lib-arabic');
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [playMode, setPlayMode] = useState<'offline' | 'stream' | null>(null);
  const [sound, setSound] = useState<Audio.Sound | null>(null);
  const [offlineMap, setOfflineMap] = useState<OfflineMap>({});
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Track[]>([]);

  const t = TRANSLATIONS[lang];
  const isRTL = lang === 'ar';
  const activeLib = libraries.find((l) => l.id === activeLibId) ?? libraries[0];

  const visibleTracks = useMemo(() => {
    const base = activeLib?.tracks ?? [];
    if (!offlineOnly) return base;
    return base.filter((tr) => Boolean(offlineMap[tr.id]));
  }, [activeLib, offlineOnly, offlineMap]);

  useEffect(() => {
    (async () => {
      await Audio.setAudioModeAsync({
        staysActiveInBackground: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
      });

      const [savedLang, savedFavs, cachedLibs, savedOffline] = await Promise.all([
        AsyncStorage.getItem('mrfay_lang'),
        AsyncStorage.getItem('mrfay_favorites'),
        loadCachedLibraries(),
        loadOfflineIndex(),
      ]);

      if (savedLang === 'ar' || savedLang === 'en') setLang(savedLang);
      if (savedFavs) setFavorites(JSON.parse(savedFavs));
      setLibraries(cachedLibs);
      if (cachedLibs[0]) setActiveLibId(cachedLibs[0].id);
      setOfflineMap(savedOffline);

      const synced = await syncLibraries(cachedLibs);
      setLibraries(synced);
    })();
  }, []);

  useEffect(() => {
    if (!autoSync || libraries.length === 0) return;
    const timer = setInterval(async () => {
      const synced = await syncLibraries(libraries);
      setLibraries(synced);
    }, 15 * 60 * 1000);
    return () => clearInterval(timer);
  }, [autoSync, libraries]);

  async function handleChangeLang(next: Lang) {
    setLang(next);
    await AsyncStorage.setItem('mrfay_lang', next);
  }

  async function toggleFavorite(track: Track) {
    setFavorites((prev) => {
      const exists = prev.some((item) => item.id === track.id);
      const next = exists ? prev.filter((item) => item.id !== track.id) : [...prev, track];
      AsyncStorage.setItem('mrfay_favorites', JSON.stringify(next));
      return next;
    });
  }

  async function playTrack(track: Track) {
    const source = resolveTrackSource(track, offlineMap);
    if (source.kind === 'unavailable') return;
    if (sound) {
      await sound.unloadAsync();
    }
    const { sound: nextSound } = await Audio.Sound.createAsync(
      { uri: source.uri },
      { shouldPlay: true }
    );
    setSound(nextSound);
    setCurrentTrack(track);
    setPlayMode(source.kind);
  }

  async function handleDownload(track: Track) {
    if (!track.allowDownload || downloadingId) return;
    setDownloadingId(track.id);
    try {
      const next = await downloadTrackForOffline(track);
      if (next) setOfflineMap(next);
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleRemoveOffline(trackId: string) {
    const next = await removeOfflineTrack(trackId);
    setOfflineMap(next);
  }

  return (
    <SafeAreaView style={[styles.root, { direction: isRTL ? 'rtl' : 'ltr' }]}>
      <StatusBar barStyle="light-content" backgroundColor="#09090B" />

      <View style={styles.topBar}>
        <Text style={styles.appTitle}>🎧 {t.appName}</Text>
      </View>

      {tab === 'settings' ? (
        <SettingsScreen
          lang={lang}
          onChangeLang={handleChangeLang}
          autoSync={autoSync}
          onToggleAutoSync={setAutoSync}
          onSyncNow={async () => setLibraries(await syncLibraries(libraries))}
          favorites={favorites}
          onPlayTrack={playTrack}
          onToggleFavorite={toggleFavorite}
        />
      ) : (
        <View style={styles.body}>
          <FlatList
            horizontal
            showsHorizontalScrollIndicator={false}
            data={libraries}
            keyExtractor={(item) => item.id}
            style={{ maxHeight: 46, marginBottom: 10 }}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[styles.libPill, activeLib && item.id === activeLib.id && styles.libPillActive]}
                onPress={() => setActiveLibId(item.id)}
              >
                <Text style={[styles.libText, activeLib && item.id === activeLib.id && styles.libTextActive]}>
                  {lang === 'ar' ? item.nameAr : item.nameEn}
                </Text>
              </TouchableOpacity>
            )}
          />

          <View style={styles.filterRow}>
            <TouchableOpacity
              style={[styles.filterChip, !offlineOnly && styles.filterChipActive]}
              onPress={() => setOfflineOnly(false)}
            >
              <Text style={[styles.filterText, !offlineOnly && styles.filterTextActive]}>{t.allTracks}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.filterChip, offlineOnly && styles.filterChipActive]}
              onPress={() => setOfflineOnly(true)}
            >
              <Text style={[styles.filterText, offlineOnly && styles.filterTextActive]}>{t.offlineOnly}</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={visibleTracks}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => {
              const isPlaying = currentTrack?.id === item.id;
              const isFav = favorites.some((f) => f.id === item.id);
              const isSaved = Boolean(offlineMap[item.id]);
              return (
                <View style={[styles.trackRow, isPlaying && styles.trackRowActive]}>
                  <TouchableOpacity style={{ flex: 1 }} onPress={() => playTrack(item)}>
                    <Text style={styles.trackTitle}>{item.title}</Text>
                    <Text style={styles.trackArtist}>{item.artist}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => toggleFavorite(item)} style={styles.favBtn}>
                    <Text style={{ color: isFav ? '#A855F7' : '#71717A', fontSize: 18 }}>
                      {isFav ? '♥' : '♡'}
                    </Text>
                  </TouchableOpacity>

                  {isSaved ? (
                    <TouchableOpacity style={styles.rmBtn} onPress={() => handleRemoveOffline(item.id)}>
                      <Text style={styles.dlText}>{t.removeOffline}</Text>
                    </TouchableOpacity>
                  ) : item.allowDownload ? (
                    <TouchableOpacity style={styles.dlBtn} onPress={() => handleDownload(item)}>
                      <Text style={styles.dlText}>
                        {downloadingId === item.id ? t.downloading : t.download}
                      </Text>
                    </TouchableOpacity>
                  ) : (
                    <Text style={styles.disabledText}>{t.notAllowed}</Text>
                  )}
                </View>
              );
            }}
          />

          {currentTrack && (
            <View style={styles.miniPlayer}>
              <Text style={styles.miniTitle}>🎧 {currentTrack.title}</Text>
              <Text style={styles.miniSub}>
                {playMode === 'offline' ? t.sourceOffline : t.sourceStream} • {t.playingBackground}
              </Text>
            </View>
          )}
        </View>
      )}

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={[styles.bottomTab, tab === 'library' && styles.bottomTabActive]}
          onPress={() => setTab('library')}
        >
          <Text style={[styles.bottomText, tab === 'library' && styles.bottomTextActive]}>
            {t.yourLibrary}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.bottomTab, tab === 'settings' && styles.bottomTabActive]}
          onPress={() => setTab('settings')}
        >
          <Text style={[styles.bottomText, tab === 'settings' && styles.bottomTextActive]}>
            {t.settings}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#09090B' },
  topBar: {
    paddingVertical: 12,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#231A38',
  },
  appTitle: { color: '#FFFFFF', fontSize: 22, fontWeight: '900', letterSpacing: 1 },
  body: { flex: 1, padding: 16 },
  libPill: {
    backgroundColor: '#14111E',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    marginEnd: 8,
    borderWidth: 1,
    borderColor: '#271E3D',
  },
  libPillActive: { backgroundColor: '#2E1854', borderColor: '#A855F7' },
  libText: { color: '#C4B5FD', fontWeight: '700' },
  libTextActive: { color: '#FFFFFF' },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  filterChip: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 999,
    backgroundColor: '#12101A',
    borderWidth: 1,
    borderColor: '#241B3A',
  },
  filterChipActive: { backgroundColor: '#7C3AED', borderColor: '#A855F7' },
  filterText: { color: '#A1A1AA', fontSize: 12, fontWeight: '700' },
  filterTextActive: { color: '#FFFFFF' },
  trackRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 16,
    backgroundColor: '#12101A',
    borderWidth: 1,
    borderColor: '#221A36',
    marginBottom: 10,
  },
  trackRowActive: { borderColor: '#8B5CF6', backgroundColor: '#1A132B' },
  trackTitle: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  trackArtist: { color: '#A1A1AA', fontSize: 13, marginTop: 2 },
  favBtn: { paddingHorizontal: 10 },
  dlBtn: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  rmBtn: {
    backgroundColor: '#3B1D5E',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#8B5CF6',
  },
  dlText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  disabledText: { color: '#71717A', fontSize: 12 },
  miniPlayer: {
    backgroundColor: '#181127',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#8B5CF6',
    marginTop: 8,
  },
  miniTitle: { color: '#FFFFFF', fontWeight: '800' },
  miniSub: { color: '#C4B5FD', fontSize: 12, marginTop: 2 },
  bottomBar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#2A1F46',
    backgroundColor: '#0E0B15',
    paddingVertical: 8,
    paddingHorizontal: 12,
    gap: 10,
  },
  bottomTab: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 14,
    alignItems: 'center',
    backgroundColor: '#151120',
  },
  bottomTabActive: { backgroundColor: '#7C3AED' },
  bottomText: { color: '#A1A1AA', fontSize: 14, fontWeight: '700' },
  bottomTextActive: { color: '#FFFFFF' },
});
