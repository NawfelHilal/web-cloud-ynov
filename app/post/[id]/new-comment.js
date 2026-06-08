import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { onAuthStateChanged } from 'firebase/auth';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    KeyboardAvoidingView, Platform,
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text, TextInput,
    View,
} from 'react-native';
import Toast from 'react-native-toast-message';
import { auth } from '../../../auth/firebaseConfig';
import { addComment } from '../../../firebase/add_comment_data';

const STAR_LABELS = ['', 'Mauvais', 'Bof', 'Bien', 'Très bien', 'Excellent !'];

function StarPicker({ value, onChange }) {
  return (
    <View style={starStyles.wrapper}>
      <Text style={starStyles.label}>Note</Text>
      <View style={starStyles.row}>
        {[1, 2, 3, 4, 5].map((n) => (
          <Pressable key={n} onPress={() => onChange(n)} hitSlop={8}>
            <Ionicons
              name={n <= value ? 'star' : 'star-outline'}
              size={36}
              color={n <= value ? '#F59E0B' : '#D1D5DB'}
            />
          </Pressable>
        ))}
      </View>
      {value > 0 && (
        <Text style={starStyles.ratingLabel}>{STAR_LABELS[value]}</Text>
      )}
    </View>
  );
}

const starStyles = StyleSheet.create({
  wrapper: {
    backgroundColor: '#FFF',
    borderRadius: 16,
    padding: 18,
    gap: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 2,
  },
  label: { fontSize: 14, fontWeight: '700', color: '#44403C', alignSelf: 'flex-start' },
  row: { flexDirection: 'row', gap: 6 },
  ratingLabel: { fontSize: 15, fontWeight: '700', color: '#F59E0B' },
});

export default function NewReviewPage() {
  const { id } = useLocalSearchParams();
  const [user, setUser]       = useState(null);
  const [content, setContent] = useState('');
  const [rating, setRating]   = useState(0);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setChecking(false);
      if (!u) router.replace('/connexion');
    });
    return unsub;
  }, []);

  const handleSubmit = async () => {
    if (!content.trim()) {
      Toast.show({ type: 'error', text1: 'Avis vide', text2: 'Écrivez votre avis sur la recette.' });
      return;
    }
    setLoading(true);
    try {
      await addComment(id, content.trim(), rating);
      Toast.show({ type: 'success', text1: '✅ Avis publié !', text2: 'Merci pour votre retour !' });
      router.replace(`/post/${id}`);
    } catch (e) {
      Toast.show({ type: 'error', text1: 'Erreur', text2: e.message });
    } finally {
      setLoading(false);
    }
  };

  if (checking) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#6366F1" style={{ flex: 1 }} />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backBtn} id="btn-back-review">
            <Ionicons name="arrow-back" size={24} color="#1C1917" />
          </Pressable>
          <Text style={styles.headerTitle}>Donner mon avis</Text>
          <Pressable
            id="btn-submit-review"
            onPress={handleSubmit}
            style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
            disabled={loading}
          >
            {loading
              ? <ActivityIndicator size="small" color="#FFF" />
              : <Text style={styles.submitBtnText}>Publier</Text>
            }
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">

          {/* Auteur */}
          <View style={styles.authorBadge}>
            <Ionicons name="person-circle-outline" size={20} color="#6366F1" />
            <Text style={styles.authorText}>
              {user?.displayName || user?.email || 'Anonyme'}
            </Text>
          </View>

          {/* ── Sélecteur d'étoiles ── */}
          <StarPicker value={rating} onChange={setRating} />

          {/* Suggestions */}
          <View style={styles.suggestionsBox}>
            <Text style={styles.suggestionsTitle}>💡 Idées pour votre avis :</Text>
            <Text style={styles.suggestionsText}>
              • Avez-vous testé la recette ?{'\n'}
              • Qu&apos;est-ce que vous avez changé ?{'\n'}
              • Proposez une variante d&apos;ingrédient !
            </Text>
          </View>

          {/* Texte */}
          <View style={styles.textSection}>
            <Text style={styles.sectionLabel}>Votre commentaire</Text>
            <TextInput
              id="input-review-content"
              style={styles.reviewInput}
              placeholder="Cette recette était délicieuse ! J'ai remplacé les pâtes par du riz..."
              placeholderTextColor="#A8A29E"
              value={content}
              onChangeText={setContent}
              multiline
              textAlignVertical="top"
              autoFocus
            />
            <Text style={styles.charCount}>{content.length} caractères</Text>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFF8F5' },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: 16, paddingVertical: 14,
    backgroundColor: '#FFF', borderBottomWidth: 1, borderBottomColor: '#FDE8D8',
  },
  backBtn: { padding: 4 },
  headerTitle: { fontSize: 17, fontWeight: '800', color: '#1C1917' },
  submitBtn: {
    backgroundColor: '#6366F1', paddingHorizontal: 18, paddingVertical: 8,
    borderRadius: 20, minWidth: 80, alignItems: 'center',
    shadowColor: '#6366F1', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3, shadowRadius: 6, elevation: 4,
  },
  submitBtnDisabled: { opacity: 0.6 },
  submitBtnText: { color: '#FFF', fontWeight: '700', fontSize: 15 },
  form: { padding: 20, gap: 14, paddingBottom: 48 },
  authorBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: '#EEF2FF', paddingHorizontal: 12, paddingVertical: 9,
    borderRadius: 12, alignSelf: 'flex-start',
  },
  authorText: { fontSize: 13, color: '#6366F1', fontWeight: '700' },
  suggestionsBox: {
    backgroundColor: '#FFF', borderRadius: 14, padding: 16,
    borderLeftWidth: 4, borderLeftColor: '#F97316',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05, shadowRadius: 4, elevation: 2,
  },
  suggestionsTitle: { fontSize: 14, fontWeight: '700', color: '#1C1917', marginBottom: 8 },
  suggestionsText: { fontSize: 13, color: '#78716C', lineHeight: 22 },
  textSection: { gap: 8 },
  sectionLabel: { fontSize: 14, fontWeight: '700', color: '#44403C' },
  reviewInput: {
    backgroundColor: '#FFF', borderWidth: 1, borderColor: '#FDE8D8', borderRadius: 14,
    padding: 14, fontSize: 15, color: '#1C1917', minHeight: 160, lineHeight: 24,
  },
  charCount: { textAlign: 'right', fontSize: 12, color: '#A8A29E' },
});
